(async () => {
  const panneau = $('#panneau'), info = $('#info'), editeur = $('#editeur'), form = $('#formService');
  let profil, metiers = [], services = [], enCours = null;
  const dire = (texte, type) => message(info, texte, type);
  const passerPro = '<a class="btn btn-plein" href="paiement.html">Passer au Pro, 29 DT par mois</a>';

  $('#sortir').addEventListener('click', seDeconnecter);

  const erreurDe = texteErreur;

  function afficherIdentite() {
    $('#identite').innerHTML = `${avatar(profil, 'moyen')}<div class="qui-suis-je"><h1>${esc(profil.nom_entreprise)}</h1>
        <p>${profil.pro ? '<span class="statut pro-verifie"><i class="fa-solid fa-circle-check"></i> Pro vérifié</span>' : '<span class="statut">Pack Gratuit</span>'} <span>${esc(profil.specialite)}</span></p>
        <a class="lien petit" href="profil-prestataire.html?id=${profil.id}">Voir mon profil public</a></div>
      <button class="btn interrupteur ${profil.disponible ? 'allume' : ''}" id="dispo" aria-pressed="${profil.disponible}"><i class="fa-solid fa-bolt"></i> <span>${profil.disponible ? 'Disponible maintenant' : 'Je suis disponible maintenant'}</span></button>
      ${profil.suspendu_motif ? `<p class="message erreur" style="flex-basis:100%"><span>Votre compte est suspendu. Motif :</span> <span>${esc(profil.suspendu_motif)}</span>. <a class="lien" href="contact.html">Contester</a></p>` : ''}`;
    // Le pack Gratuit voit en un coup d'œil ce que le Pro lui apporterait
    $('#offrePro').innerHTML = profil.pro ? '' : `<div class="offre-pro"><p><strong>Passez Pro pour 29 DT par mois.</strong> <span>Recevez les urgences tout de suite, publiez sans limite et passez en tête de l’accueil.</span></p><a class="btn btn-jaune" href="paiement.html">Passer au Pro</a></div>`;
    document.querySelectorAll('[data-pro]').forEach((b) => {
      b.querySelector('.verrou-pro')?.remove();
      if (!profil.pro) b.insertAdjacentHTML('beforeend', '<i class="fa-solid fa-lock verrou-pro" aria-label="Pack Pro"></i>');
    });
  }

  // Les chiffres du jour en haut de l'espace : ce qui attend une réponse d'abord
  async function majCompteurs(attente) {
    try {
      const [n, interventions, mesServices, stats] = await Promise.all([attente ?? majPastilles(), monAppel('mes_interventions'), monAppel('mes_projets'),
        profil.pro ? monAppel('mes_statistiques').catch(() => []) : []]);
      const enCours = interventions.filter((d) => d.statut !== 'terminee').length;
      const enLigne = mesServices.filter((x) => x.publie).length;
      const tuiles = [
        ['urgences', n.urgences ?? 0, (n.urgences ?? 0) > 1 ? 'Urgences à traiter' : 'Urgence à traiter', 'fa-bolt', true],
        ['demandes', n.demandes ?? 0, (n.demandes ?? 0) > 1 ? 'Demandes à traiter' : 'Demande à traiter', 'fa-inbox', true],
        ['interventions', enCours, enCours > 1 ? 'Interventions en cours' : 'Intervention en cours', 'fa-calendar-check'],
        profil.pro
          ? ['statistiques', Number(stats[0]?.vues ?? 0), 'Vues en 30 jours', 'fa-eye']
          : ['projets', Math.min(enLigne, CFG.limiteGratuite), 'Services en ligne', 'fa-layer-group', false, `/${CFG.limiteGratuite}`],
      ];
      $('#compteurs').innerHTML = tuiles.map(([onglet, v, t, i, urgent, suite = '']) => `<a class="compteur ${urgent && v ? 'attention' : ''}" href="#${onglet}"><i class="fa-solid ${i}"></i><strong data-compte="${v}" data-suite="${suite}">${$('#compteurs [href="#' + onglet + '"] strong')?.textContent ?? '0' + suite}</strong><span>${t}</span></a>`).join('');
      compterJusqua($('#compteurs'));
      // La prochaine chose à faire, en une ligne
      const prochaine = n.urgences ? [`${n.urgences > 1 ? 'Des clients attendent' : 'Un client attend'} : répondez vite, le premier qui répond est souvent choisi.`, 'Répondre', '#urgences']
        : n.demandes ? ['De nouvelles demandes correspondent à votre métier.', 'Voir', '#demandes']
        : !enLigne ? ['Publiez votre premier service pour apparaître dans les recherches.', 'Publier', 'espace.html?nouveau=1']
        : !profil.disponible ? ['Libre maintenant ? Activez « Disponible » pour recevoir des appels urgents.', '', ''] : null;
      $('#prochaine').innerHTML = prochaine ? `<p class="prochaine"><i class="fa-solid fa-circle-arrow-right"></i><span>${prochaine[0]}</span>${prochaine[1] ? `<a class="lien" href="${prochaine[2]}">${prochaine[1]}</a>` : ''}</p>` : '';
    } catch (e) { console.error(e); }
  }

  // Photo de profil : recadrée dans un cercle avant d'être enregistrée
  let photoRecadree = null;
  $('#panneau').addEventListener('change', async (e) => {
    if (e.target.name !== 'photo' || e.target.form?.id !== 'formProfil' || !e.target.files[0]) return;
    try {
      const photo = await recadrerPhoto(e.target.files[0]);
      e.target.value = '';
      if (!photo) return;
      photoRecadree = photo;
      const zone = $('.champ-photo .avatar');
      zone.outerHTML = `<img class="avatar grand" src="${photo}" alt="">`;
      $('#etatPhoto').textContent = T('Nouvelle photo prête. Cliquez sur Enregistrer pour la publier.');
    } catch (err) { dire(erreurDe(err), 'erreur'); }
  });

  let demandes = [];
  const carteDemande = (d) => `<article class="demande"><div><h3>${esc(d.titre)}</h3><span class="dispo ${d.urgent ? 'urgent' : ''}">${DELAIS[d.delai]}</span></div>
      <p class="petit gris"><span>${esc(d.metier)}</span>${d.quartier ? `, <span>${esc(d.quartier)}</span>` : ''}, <span>${dateTexte(d.cree_le)}</span>${d.tranche ? `, <span>${esc(d.tranche)}</span>` : ''}</p>
      ${d.ouvre_le ? `<p class="verrou"><i class="fa-solid fa-lock"></i> <span>Détails et numéro dans ${attente(d.ouvre_le)}</span></p>` : `
        <p class="texte">${esc(d.description)}</p>${photosDemande(d.photos)}
        ${d.disponibilites ? `<p class="petit"><span>Disponibilités :</span> <span>${esc(d.disponibilites)}</span></p>` : ''}
        <p class="petit"><strong>${esc(d.nom)}</strong></p>
        ${d.ma_reponse ? `<p class="message">Vous avez répondu : <span>${prixReponse(d.ma_reponse.prix)}</span>, <span>${esc(d.ma_reponse.quand)}</span></p>` : ''}
        <div class="actions">${d.ma_reponse || d.nb_reponses < 5 ? `<button class="btn btn-plein" data-action="repondre" data-id="${d.id}">${d.ma_reponse ? 'Modifier ma réponse' : 'Répondre avec un prix'}</button>` : ''}
          <a class="btn" href="tel:+216${d.telephone}"><i class="fa-solid fa-phone"></i> <span>${telTexte(d.telephone)}</span></a>
          <a class="btn" target="_blank" rel="noopener" href="${lienWhatsapp('216' + d.telephone, `Bonjour ${d.nom}, je réponds à votre demande sur ArtizPro : « ${d.titre} ».`)}"><i class="fa-brands fa-whatsapp"></i> <span>WhatsApp</span></a></div>
        <p class="petit gris"><span>${d.nb_reponses} réponse${d.nb_reponses > 1 ? 's' : ''} sur 5</span></p>${lienSignaler('demande', d.id)}`}</article>`;
  async function listeDemandes(urgent) {
    demandes = (await monAppel('mes_demandes')).filter((d) => d.urgent === urgent);
    return `<h2 style="margin-bottom:6px">${urgent ? 'Urgences des clients' : 'Demandes des clients'}</h2><p class="gris" style="margin-bottom:20px">${profil.pro ? 'Vous les voyez dès leur publication.' : urgent ? 'Les artisans Pro les voient tout de suite. Vous les voyez après 30 minutes.' : 'Les artisans Pro les voient tout de suite. Vous les voyez après 24 h.'}</p>
      ${!profil.pro && demandes.some((d) => d.ouvre_le) ? `<div class="jauge"><strong>Des clients attendent une réponse</strong>${passerPro}</div>` : ''}
      ${demandes.map(carteDemande).join('') || `<div class="vide"><i class="fa-solid fa-inbox"></i><h3>${urgent ? 'Aucune urgence pour vos métiers' : 'Aucune demande pour vos métiers'}</h3><p class="gris">Vous voyez ici votre métier et les métiers de vos services.</p></div>`}`;
  }

  const onglets = {
    async projets() {
      services = await monAppel('mes_projets');
      const publies = services.filter((s) => s.publie), n = publies.length, max = CFG.limiteGratuite;
      const visibles = new Set((profil.pro ? publies : publies.slice(0, max)).map((s) => s.id));
      const jauge = profil.pro
        ? `<div class="jauge"><strong>${n} service${n > 1 ? 's' : ''} publié${n > 1 ? 's' : ''}</strong><span class="gris">Illimité avec le pack Pro</span></div>`
        : `<div class="jauge"><strong>${n} service${n > 1 ? 's' : ''} sur ${max}</strong><progress max="${max}" value="${Math.min(n, max)}" aria-label="Services publiés"></progress>${n >= max ? passerPro : ''}</div>
           ${n > max ? `<p class="message info" style="margin-bottom:18px">Votre pack Pro est terminé. Seuls vos ${max} premiers services sont visibles.</p>` : ''}`;
      const etapes = [
        [services.length > 0, 'Publiez un service avec son prix', '<button class="lien" data-action="nouveau">Publier</button>'],
        [!!profil.photo, 'Ajoutez votre photo de profil', '<a class="lien" href="#profil">Ajouter</a>'],
        [JOURS.some((j) => profil.horaires?.[j]), 'Indiquez vos horaires', '<a class="lien" href="#horaires">Indiquer</a>'],
        ...(profil.pro ? [[!!(await appeler('avis_de', { p_compte: profil.id, p_limite: 1 })).length, 'Demandez un premier avis à un client', '<a class="lien" href="#avis">Demander</a>']] : []),
      ];
      const reste = etapes.filter(([fait]) => !fait).length;
      const guide = reste ? `<section class="guide"><h2>Pour recevoir plus de clients</h2><ul>${etapes.map(([fait, t, a]) => `<li class="${fait ? 'fait' : ''}"><i class="fa-${fait ? 'solid fa-circle-check' : 'regular fa-circle'}"></i><span>${t}</span>${fait ? '' : a}</li>`).join('')}</ul></section>` : '';
      return `${guide}<div class="titre-ligne"><h2>Mes services</h2><button class="btn btn-plein" data-action="nouveau"><i class="fa-solid fa-plus"></i> Nouveau service</button></div>${jauge}
        ${services.map((s) => `<div class="ligne-service"><div class="service-image">${imageService(s, metiers)}</div>
          <div><strong>${esc(s.titre)}</strong><div class="petit gris"><span>${esc(s.metier)}</span>, <span>${prixTexte(s.prix)}</span></div><span class="etat ${visibles.has(s.id) ? '' : 'brouillon'}">${visibles.has(s.id) ? 'En ligne' : s.publie ? 'Masqué, pack Pro terminé' : 'Brouillon'}</span></div>
          <div class="actions"><button class="btn" data-action="modifier" data-id="${s.id}">Modifier</button><button class="btn" data-action="basculer" data-id="${s.id}">${s.publie ? 'Retirer' : 'Publier'}</button><button class="btn" data-action="supprimer" data-id="${s.id}" aria-label="Supprimer ${esc(s.titre)}"><i class="fa-solid fa-trash"></i></button></div></div>`).join('')
        || '<div class="vide"><i class="fa-solid fa-layer-group"></i><h3>Publiez votre premier service</h3><p class="gris">Décrivez une prestation précise avec son prix. Les clients vous contacteront directement.</p></div>'}`;
    },
    async profil() {
      setTimeout(async () => {
        const f = $('#formProfil');
        await remplirMetiers(f.specialite, 'Choisir');
        for (const c of ['specialite']) {
          if (profil[c] && ![...f[c].options].some((o) => o.value === profil[c])) f[c].add(new Option(profil[c], profil[c]));
          f[c].value = profil[c];
        }
      });
      return `<h2 style="margin-bottom:20px">Mon profil</h2><form class="formulaire etroit" style="margin:0" id="formProfil">
        <div class="champ-photo">${avatar(profil, 'grand')}<div><p class="petit gris" id="etatPhoto">${profil.photo ? 'Votre photo de profil.' : 'Ajoutez une photo : les clients appellent plus volontiers.'}</p>
          <label class="btn btn-contour"><i class="fa-solid fa-camera"></i> <span>${profil.photo ? 'Changer la photo' : 'Ajouter une photo'}</span><input type="file" name="photo" accept="image/*" class="cache"></label></div></div>
        <label class="champ"><span>Nom ou nom de l’entreprise</span><input name="nom_entreprise" minlength="2" maxlength="80" required value="${esc(profil.nom_entreprise)}"></label>
        <label class="champ"><span>Votre métier</span><select name="specialite" required></select></label>
        <label class="champ"><span>Email public (facultatif)</span><input name="email" type="email" maxlength="120" value="${esc(profil.email)}"></label>
        <label class="champ"><span>Présentation</span><textarea name="description" maxlength="2000">${esc(profil.description)}</textarea></label>
        <p class="petit gris"><span>Numéro du compte :</span> <span>${telTexte(profil.telephone)}</span>. <span>Pour le changer, contactez ArtizPro.</span></p>
        <div><button class="btn btn-plein">Enregistrer</button></div></form>`;
    },
    horaires() {
      const choix = ['Fermé', '08:00 - 12:00', '08:00 - 14:00', '08:00 - 18:00', '13:00 - 19:00', 'Sur rendez-vous', 'Urgences 24h/24'];
      return `<h2 style="margin-bottom:20px">Horaires</h2><form class="formulaire etroit" style="margin:0" id="formHoraires"><div class="deux">${JOURS.map((j) => `<label class="champ"><span>${j[0].toUpperCase() + j.slice(1)}</span><select name="${j}"><option value="">Non précisé</option>${choix.map((c) => `<option value="${c}" ${profil.horaires?.[j] === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`).join('')}</div><div><button class="btn btn-plein">Enregistrer</button></div></form>`;
    },
    async galerie() {
      if (!profil.pro) return `<h2 style="margin-bottom:20px">Galerie</h2><div class="vide"><i class="fa-solid fa-images"></i><h3>Montrez vos réalisations</h3><p class="gris">Le pack Pro ajoute une galerie de 10 photos à votre profil.</p>${passerPro}</div>`;
      const photos = await appeler('galerie_de', { p_compte: profil.id });
      return `<h2 style="margin-bottom:6px">Galerie</h2><p class="gris" style="margin-bottom:20px">${photos.length} photo${photos.length > 1 ? 's' : ''} sur 10</p>
        ${photos.length < 10 ? `<form class="formulaire etroit" style="margin:0 0 28px" id="formGalerie"><div class="deux"><label class="champ"><span>Photo</span><input type="file" name="photo" accept="image/*" required></label><label class="champ"><span>Titre</span><input name="titre" maxlength="80" placeholder="Cuisine rénovée à Bizerte"></label></div><div><button class="btn btn-plein">Ajouter la photo</button></div></form>` : ''}
        <div class="galerie">${photos.map((g) => `<figure><img src="${esc(urlImage(g.image))}" alt="${esc(g.titre)}"><figcaption>${esc(g.titre)}</figcaption><button class="lien petit" data-action="retirerPhoto" data-id="${g.id}">Supprimer</button></figure>`).join('')}</div>`;
    },
    urgences: () => listeDemandes(true),
    demandes: () => listeDemandes(false),
    async interventions() {
      const liste = await monAppel('mes_interventions');
      const carte = (d) => `<article class="demande"><div><h3>${esc(d.titre)}</h3><span class="dispo ${d.statut === 'terminee' ? 'fini' : ''}">${d.statut === 'terminee' ? 'Terminée' : 'Le client vous a choisi'}</span></div>
        <p class="petit gris"><span>${esc(d.metier)}</span>${d.quartier ? `, <span>${esc(d.quartier)}</span>` : ''}</p>
        <p><strong>${prixReponse(d.prix)}</strong>, <span>${esc(d.quand)}</span></p>
        ${d.statut === 'terminee' ? (d.note ? `<p class="petit"><span>Note du client :</span> <strong>${d.note}/5</strong></p>` : '') : `<p class="texte">${esc(d.description)}</p>${photosDemande(d.photos)}
          ${d.disponibilites ? `<p class="petit"><span>Disponibilités :</span> <span>${esc(d.disponibilites)}</span></p>` : ''}<p class="petit"><strong>${esc(d.nom)}</strong></p>
          <div class="actions"><a class="btn btn-vert" href="tel:+216${d.telephone}"><i class="fa-solid fa-phone"></i> <span>${telTexte(d.telephone)}</span></a><a class="btn" target="_blank" rel="noopener" href="${lienWhatsapp('216' + d.telephone, `Bonjour ${d.nom}, vous m’avez choisi sur ArtizPro pour « ${d.titre} ».`)}"><i class="fa-brands fa-whatsapp"></i> <span>WhatsApp</span></a></div>`}</article>`;
      return `<h2 style="margin-bottom:6px">Mes interventions</h2><p class="gris" style="margin-bottom:20px">Les clients qui vous ont choisi. Quand le travail est fini, ils le confirment${profil.pro ? ' et vous laissent un avis' : ''}.</p>
        ${liste.map(carte).join('') || '<div class="vide"><i class="fa-solid fa-screwdriver-wrench"></i><h3>Aucune intervention pour le moment</h3><p class="gris">Répondez vite aux urgences avec un prix clair : le client compare et choisit.</p></div>'}`;
    },
    async avis() {
      if (!profil.pro) return `<h2 style="margin-bottom:20px">Avis des clients</h2><div class="vide"><i class="fa-solid fa-star-half-stroke"></i><h3>Les avis sont réservés au pack Pro</h3><p class="gris">Avec le Pro, vos clients laissent une note sur votre profil, et les étoiles s’affichent sur vos services.</p><a class="btn btn-plein" href="paiement.html">Passer au Pro, 29 DT par mois</a></div>`;
      const avis = await appeler('avis_de', { p_compte: profil.id });
      return `<h2 style="margin-bottom:6px">Avis des clients</h2><p class="gris" style="margin-bottom:20px">Après un travail, envoyez un lien à votre client. Il sert une seule fois.</p>
        <form class="formulaire etroit" style="margin:0 0 30px" id="formAvis"><label class="champ"><span>Prénom du client</span><input name="client" required minlength="2" maxlength="60"></label><div><button class="btn btn-plein">Créer le lien</button></div><div id="lienAvis"></div></form>
        ${listeAvis(avis) || '<p class="gris">Pas encore d’avis.</p>'}`;
    },
    async parrainage() {
      const [n] = await monAppel('mes_filleuls');
      const lien = lienSite('prestataire.html?parrain=' + profil.id);
      return `<h2 style="margin-bottom:6px">Parrainage</h2><p class="gris" style="margin-bottom:20px">Invitez un artisan de Bizerte. Quand il active son premier pack Pro payé, vous gagnez un mois de Pro.</p>
        ${boutonsPartage(lien, 'Rejoins-moi sur ArtizPro, le site des artisans de Bizerte :')}
        <div class="chiffres deux-colonnes"><div><strong>${n.inscrits}</strong><span>Artisans inscrits</span></div><div><strong>${n.mois_gagnes}</strong><span>Mois de Pro gagnés</span></div></div>
        <h3 class="sous">Partager mon profil</h3>${boutonsPartage(lienSite('profil-prestataire.html?id=' + profil.id), profil.nom_entreprise + ', ' + profil.specialite + ' :')}`;
    },
    async statistiques() {
      if (!profil.pro) return `<h2 style="margin-bottom:20px">Statistiques</h2><div class="vide"><i class="fa-solid fa-chart-column"></i><h3>Suivez vos contacts</h3><p class="gris">Le pack Pro affiche les vues de vos services et les clics sur votre numéro.</p>${passerPro}</div>`;
      const [n] = await monAppel('mes_statistiques');
      return `<h2 style="margin-bottom:6px">Statistiques</h2><p class="gris" style="margin-bottom:20px">30 derniers jours</p><div class="chiffres"><div><strong>${n.vues}</strong><span>Vues</span></div><div><strong>${n.clics_appel}</strong><span>Clics sur le téléphone</span></div><div><strong>${n.clics_whatsapp}</strong><span>Clics sur WhatsApp</span></div></div>`;
    },
    async pack() {
      return `<h2 style="margin-bottom:20px">Mon pack</h2><div class="pack ${profil.pro ? 'fort' : ''}" style="max-width:520px"><h2>${profil.pro ? 'Pro' : 'Gratuit'}</h2>
        <p>${profil.pro ? profil.pro_jusqu_au ? `Actif jusqu’au ${dateTexte(profil.pro_jusqu_au)}.` : 'Actif, sans date de fin.' : `${CFG.limiteGratuite} services publiés au maximum.`}</p>
        ${profil.pro ? '<a class="btn" href="paiement.html">Prolonger d’un mois</a>' : passerPro}</div><p style="margin-top:18px"><a class="lien" href="aide.html#tableau">Voir ce que chaque pack permet</a></p>`;
    },
  };

  let ouvert;
  const feuille = $('#feuilleMenu');
  const mobile = () => matchMedia('(max-width: 900px)').matches;
  // Sur téléphone, toutes les rubriques s'ouvrent dans une feuille qui monte du bas
  function ouvrirMenu() {
    const nav = $('#onglets'), groupes = [];
    for (const el of nav.children) {
      if (el.classList.contains('groupe')) groupes.push({ titre: el.textContent, boutons: [] });
      else if (el.matches('button')) (groupes.at(-1) ?? groupes[groupes.push({ titre: '', boutons: [] }) - 1]).boutons.push(el);
    }
    $('#contenuMenu').innerHTML = groupes.map((g) => `<p class="groupe">${esc(g.titre)}</p><div class="tuiles-menu">${g.boutons.map((b) =>
      `<button type="button" data-vers="${b.dataset.onglet ?? 'sortir'}" ${b.getAttribute('aria-current') === 'true' ? 'aria-current="true"' : ''}>${b.innerHTML}</button>`).join('')}</div>`).join('');
    feuille.showModal();
  }
  $('#selecteur').addEventListener('click', ouvrirMenu);
  $('#fermerMenu').addEventListener('click', () => feuille.close());
  feuille.addEventListener('click', (e) => {
    if (e.target === feuille) return feuille.close();
    const b = e.target.closest('[data-vers]');
    if (!b) return;
    feuille.close();
    if (b.dataset.vers === 'sortir') return seDeconnecter();
    history.replaceState(null, '', '#' + b.dataset.vers); marquerBarre(); ouvrir(b.dataset.vers);
  });

  async function ouvrir(nom) {
    if (nom === 'menu') { if (mobile()) ouvrirMenu(); nom = ouvert ?? 'projets'; history.replaceState(null, '', '#' + nom); marquerBarre(); }
    const change = ouvert !== nom;
    ouvert = nom = Object.hasOwn(onglets, nom) ? nom : 'projets';
    document.querySelectorAll('[data-onglet]').forEach((b) => b.setAttribute('aria-current', b.dataset.onglet === nom));
    const barre = $('#onglets'), actif = $(`[data-onglet=${nom}]`);
    barre.scrollLeft += actif.getBoundingClientRect().left - barre.getBoundingClientRect().left - 16;
    $('#selecteurNom').innerHTML = actif.innerHTML;
    try {
      const html = await onglets[nom]();
      if (ouvert !== nom) return;
      panneau.innerHTML = html;
      if (change) { panneau.classList.remove('entre'); void panneau.offsetWidth; panneau.classList.add('entre'); }
    } catch (e) { dire(erreurDe(e), 'erreur'); }
  }

  async function editer(service = null) {
    enCours = service;
    form.reset();
    $('#infoService').hidden = true;
    $('#editeurTitre').textContent = service ? 'Modifier le service' : 'Nouveau service';
    await remplirMetiers(form.metier, 'Choisir');
    const v = service ?? { metier: profil.specialite };
    for (const c of ['titre', 'description', 'prix', 'delai', 'metier']) form[c].value = v[c] ?? '';
    const apercu = $('#apercu');
    apercu.hidden = !service?.image;
    if (service?.image) apercu.src = urlImage(service.image);
    editeur.showModal();
  }
  form.photo.addEventListener('change', () => {
    const f = form.photo.files[0];
    if (f) { $('#apercu').src = URL.createObjectURL(f); $('#apercu').hidden = false; }
  });
  $('#annuler').addEventListener('click', () => editeur.close());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const boutons = [...form.querySelectorAll('button')];
    const publie = e.submitter?.value !== '';
    boutons.forEach((b) => { b.disabled = true; });
    try {
      const titre = form.titre.value.trim(), description = form.description.value.trim();
      if (titre.length < 8 || description.length < 20) {
        return message($('#infoService'), 'Écrivez un titre d’au moins 8 caractères et une description d’au moins 20.', 'erreur');
      }
      await monAppel('enregistrer_projet', {
        p_id: enCours?.id ?? null, p_titre: titre, p_metier: form.metier.value, p_description: description,
        p_prix: form.prix.value ? Number(form.prix.value) : null, p_delai: form.delai.value.trim(), p_publie: publie,
        p_image: form.photo.files[0] ? await preparerPhoto(form.photo.files[0], 800) : null,
      });
      editeur.close();
      await ouvrir('projets');
      majCompteurs();
      dire(publie ? 'Service publié.' : 'Brouillon enregistré.');
    } catch (err) {
      message($('#infoService'), erreurDe(err), 'erreur');
    } finally { boutons.forEach((b) => { b.disabled = false; }); }
  });

  panneau.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    const s = services.find((x) => x.id === Number(b.dataset.id));
    await pendant(b, async () => {
      try {
        if (b.dataset.action === 'nouveau') await editer();
        if (b.dataset.action === 'repondre') return ouvrirReponse(demandes.find((d) => d.id === Number(b.dataset.id)));
        if (b.dataset.action === 'modifier') await editer(s);
        if (b.dataset.action === 'basculer') {
          await monAppel('publier_projet', { p_id: s.id, p_publie: !s.publie });
          await ouvrir('projets'); majCompteurs(); dire(s.publie ? 'Service retiré. Il reste dans vos brouillons.' : 'Service publié.');
        }
        if (b.dataset.action === 'supprimer' && confirm(T('Supprimer définitivement ce service ?'))) {
          await monAppel('supprimer_projet', { p_id: s.id });
          await ouvrir('projets'); majCompteurs(); dire('Service supprimé.');
        }
        if (b.dataset.action === 'retirerPhoto' && confirm(T('Supprimer cette photo ?'))) {
          await monAppel('supprimer_photo', { p_id: b.dataset.id });
          await ouvrir('galerie'); dire('Photo supprimée.');
        }
      } catch (err) { dire(erreurDe(err), 'erreur'); }
    });
  });

  panneau.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    await pendant($('button', f), async () => {
      try {
        if (f.id === 'formGalerie') {
          await monAppel('ajouter_photo', { p_titre: f.titre.value.trim(), p_image: await preparerPhoto(f.photo.files[0], 900) });
          await ouvrir('galerie');
          return dire('Photo ajoutée.');
        }
        if (f.id === 'formAvis') {
          const client = f.client.value.trim();
          const lien = lienSite('avis.html#' + await monAppel('creer_lien_avis', { p_client: client }));
          $('#lienAvis').innerHTML = `<p class="message" style="margin-bottom:12px">Lien prêt. Envoyez-le à votre client.</p>${boutonsPartage(lien, `Bonjour ${client}, merci pour votre confiance. Pouvez-vous laisser un avis sur mon travail ?`)}`;
          $('#lienAvis .btn-contour').remove(); // pas de Facebook : ce lien est personnel
          f.client.value = '';
          return;
        }
        if (f.id === 'formHoraires') {
          const horaires = Object.fromEntries(JOURS.map((j) => [j, f[j].value]).filter(([, v]) => v));
          await monAppel('modifier_horaires', { p_horaires: horaires });
          profil.horaires = horaires;
          return dire('Horaires enregistrés.');
        }
        const ligne = { nom_entreprise: f.nom_entreprise.value.trim(), specialite: f.specialite.value, supporter: false, email: f.email.value.trim(), description: f.description.value.trim() };
        const photo = photoRecadree;
        await monAppel('modifier_profil', { p_nom: ligne.nom_entreprise, p_specialite: ligne.specialite, p_ville: VILLE, p_email: ligne.email, p_description: ligne.description, p_supporter: ligne.supporter, p_photo: photo });
        Object.assign(profil, ligne, photo && { photo });
        photoRecadree = null;
        afficherIdentite();
        dire('Profil enregistré.');
      } catch (err) { dire(erreurDe(err), 'erreur'); }
    });
  });

  // Répondre à une demande : un prix, un moment, un message
  const fenetre = $('#fenetreReponse'), formReponse = $('#formReponse');
  let demandeEnCours = null;
  function ouvrirReponse(d) {
    demandeEnCours = d;
    formReponse.reset();
    $('#infoReponse').hidden = true;
    $('#titreReponse').textContent = d.titre;
    const moments = d.urgent ? ['Tout de suite', 'Dans 30 minutes', 'Dans 1 heure', 'Dans 2 heures', 'Ce soir', 'Demain matin'] : ['Aujourd’hui', 'Demain', 'Dans 2 jours', 'Cette semaine', 'La semaine prochaine', 'À convenir ensemble'];
    formReponse.quand.innerHTML = moments.map((m) => `<option value="${m}">${m}</option>`).join('');
    if (d.ma_reponse) { formReponse.prix.value = d.ma_reponse.prix ?? ''; formReponse.quand.value = d.ma_reponse.quand; formReponse.message.value = d.ma_reponse.message; }
    fenetre.showModal();
  }
  $('#annulerReponse').addEventListener('click', () => fenetre.close());
  formReponse.addEventListener('submit', (e) => {
    e.preventDefault();
    pendant($('.btn-plein', formReponse), async () => {
      try {
        await monAppel('repondre', { p_besoin: demandeEnCours.id, p_prix: formReponse.prix.value ? Number(formReponse.prix.value) : null, p_quand: formReponse.quand.value, p_message: formReponse.message.value.trim() });
        declencherAlertes();
        majPastilles();
        fenetre.close();
        await ouvrir(ouvert);
        majCompteurs();
        dire('Réponse envoyée. Le client la voit dans son espace.');
      } catch (err) { message($('#infoReponse'), texteErreur(err), 'erreur'); }
    });
  });
  // Les urgences arrivent sans recharger la page
  setInterval(() => {
    if (!document.hidden && !document.querySelector('dialog[open]')) { if (['urgences', 'demandes', 'interventions'].includes(ouvert)) ouvrir(ouvert); majCompteurs(); }
  }, 30000);

  $('#identite').addEventListener('click', (e) => {
    const b = e.target.closest('#dispo');
    if (b) pendant(b, async () => {
      try {
        await monAppel('changer_disponibilite', { p_actif: !profil.disponible });
        profil.disponible = !profil.disponible;
        afficherIdentite();
        dire(profil.disponible ? 'Les clients peuvent vous appeler pour une urgence pendant 8 heures.' : 'Vous n’êtes plus affiché comme disponible.');
      } catch (err) { dire(erreurDe(err), 'erreur'); }
    });
  });

  $('#onglets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-onglet]');
    if (b) { info.hidden = true; history.replaceState(null, '', '#' + b.dataset.onglet); ouvrir(b.dataset.onglet); }
  });

  window.addEventListener('hashchange', () => ouvrir(location.hash.slice(1)));
  try {
    [profil, metiers] = await Promise.all([monProfil(), chargerMetiers()]);
    afficherIdentite();
    alertes.afficher($('#alertes'), 'Recevez les urgences sur votre téléphone');
    // Sans onglet demandé, les urgences en attente passent en premier
    const enAttente = await majPastilles();
    majCompteurs(enAttente);
    await ouvrir(location.hash.slice(1) || (enAttente.urgences && !param('nouveau') ? 'urgences' : 'projets'));
    if (param('nouveau')) { history.replaceState(null, '', 'espace.html'); await editer(); }
  } catch (e) { dire(texteErreur(e), 'erreur'); }
})();

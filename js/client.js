(async () => {
  const panneau = $('#panneau'), info = $('#info');
  let moi;
  const identite = () => {
    $('#identite').innerHTML = `${avatar({ nom_entreprise: moi.nom }, 'moyen')}<div class="qui-suis-je"><h1>${esc(moi.nom)}</h1><p><span class="statut">Compte client</span> <span>${telTexte(moi.telephone)}</span></p></div>
      <a class="btn btn-jaune" href="besoin.html"><i class="fa-solid fa-bolt"></i> <span>Publier une urgence</span></a>
      ${moi.suspendu_motif ? `<p class="message erreur" style="flex-basis:100%"><span>Votre compte est suspendu. Motif :</span> <span>${esc(moi.suspendu_motif)}</span>. <a class="lien" href="contact.html">Contester</a></p>` : ''}`;
  };
  // Trois chiffres pour voir d'un coup d'œil où en sont vos urgences
  const compteurs = () => {
    const enCours = mesDemandes.filter((b) => b.statut !== 'terminee');
    const reponses = mesDemandes.filter((b) => b.statut === 'ouverte').reduce((n, b) => n + b.reponses.length, 0);
    const chiffres = [
      [enCours.length, enCours.length > 1 ? 'Urgences en cours' : 'Urgence en cours', 'fa-bolt'],
      [reponses, reponses > 1 ? 'Réponses à comparer' : 'Réponse à comparer', 'fa-comments'],
      [mesDemandes.length - enCours.length, mesDemandes.length - enCours.length > 1 ? 'Travaux terminés' : 'Travail terminé', 'fa-circle-check'],
    ];
    const avant = [...document.querySelectorAll('#compteurs strong')].map((e) => e.textContent);
    $('#compteurs').innerHTML = chiffres.map(([n, t, i], k) => `<a class="compteur ${n && i === 'fa-comments' ? 'attention' : ''}" href="client.html#demandes"><i class="fa-solid ${i}"></i><strong data-compte="${n}">${avant[k] ?? 0}</strong><span>${t}</span></a>`).join('');
    compterJusqua($('#compteurs'));
    // La prochaine chose à faire, en une ligne
    const choisi = mesDemandes.find((b) => b.statut === 'attribuee');
    const prochaine = reponses ? ['Des artisans ont répondu : comparez les prix et choisissez.', 'Comparer']
      : choisi ? ['Le travail est fini ? Confirmez-le dans votre urgence.', 'Voir']
      : enCours.length ? ['Votre urgence est transférée. Les réponses arrivent ici.', ''] : ['Un problème à la maison ? Publiez une urgence, c’est gratuit.', ''];
    $('#prochaine').innerHTML = `<p class="prochaine"><i class="fa-solid fa-circle-arrow-right"></i><span>${prochaine[0]}</span>${prochaine[1] ? `<a class="lien" href="client.html#demandes">${prochaine[1]}</a>` : ''}</p>`;
  };
  const onglets = {
    demandes: listeMesDemandes,
    compte() {
      return `<h2 style="margin-bottom:20px">Mon compte</h2><form class="formulaire etroit" style="margin:0" id="formCompte">
        <label class="champ"><span>Votre nom</span><input name="nom" minlength="2" maxlength="60" required value="${esc(moi.nom)}"></label>
        <p class="petit gris"><span>Numéro du compte :</span> <span>${telTexte(moi.telephone)}</span>. <span>Pour le changer, contactez ArtizPro.</span></p>
        <div><button class="btn btn-plein">Enregistrer</button></div></form>
        <div class="guide" style="margin-top:36px"><h2>Vous êtes aussi artisan ?</h2><p>Transformez votre compte pour publier vos services. Vous gardez votre numéro et votre mot de passe, mais vos urgences en cours sont supprimées : un artisan ne publie pas d’urgences.</p><p style="margin-top:14px"><a class="btn btn-contour" href="prestataire.html">Devenir artisan</a></p></div>`;
    },
  };
  let ouvert;
  async function ouvrir(nom) {
    if (!Object.hasOwn(onglets, nom)) nom = 'demandes';
    ouvert = nom;
    document.querySelectorAll('[data-onglet]').forEach((b) => b.setAttribute('aria-current', b.dataset.onglet === nom));
    const barre = $('#onglets'), actif = $(`[data-onglet=${nom}]`);
    barre.scrollLeft += actif.getBoundingClientRect().left - barre.getBoundingClientRect().left - 16;
    try {
      const change = panneau.dataset.onglet !== nom, html = await onglets[nom]();
      if (ouvert !== nom) return;
      panneau.innerHTML = html; panneau.dataset.onglet = nom; compteurs();
      if (change) { panneau.classList.remove('entre'); void panneau.offsetWidth; panneau.classList.add('entre'); }
    } catch (e) { message(info, texteErreur(e), 'erreur'); }
  }
  $('#sortir').addEventListener('click', seDeconnecter);
  window.addEventListener('hashchange', () => ouvrir(location.hash.slice(1)));
  $('#onglets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-onglet]');
    if (b) { info.hidden = true; history.replaceState(null, '', 'client.html#' + b.dataset.onglet); ouvrir(b.dataset.onglet); }
  });
  const fin = $('#fenetreFin'), formFin = $('#formFin');
  let aTerminer = null, avecAvis = true;
  $('#annulerFin').addEventListener('click', () => fin.close());
  formFin.addEventListener('submit', (e) => {
    e.preventDefault();
    pendant($('.btn-plein', formFin), async () => {
      try {
        await monAppel('terminer_besoin', avecAvis
          ? { p_id: aTerminer, p_note: Number(formFin.note.value), p_commentaire: formFin.commentaire.value.trim() }
          : { p_id: aTerminer, p_note: null, p_commentaire: '' });
        fin.close(); await ouvrir('demandes'); message(info, avecAvis ? 'Merci, votre avis est publié.' : 'C’est noté, le travail est terminé.');
      } catch (err) { message($('#infoFin'), texteErreur(err), 'erreur'); }
    });
  });
  const ACTIONS = {
    async choisir(id) {
      if (!confirm(T('Choisir cet artisan ? Les autres ne verront plus votre urgence.'))) return;
      await monAppel('choisir_reponse', { p_reponse: id }); declencherAlertes(); return 'Artisan choisi. Appelez-le pour confirmer l’heure.';
    },
    async rouvrir(id) { await monAppel('rouvrir_besoin', { p_id: id }); return 'Votre urgence est de nouveau en ligne.'; },
    async fermer(id) {
      if (!confirm(T('Supprimer votre urgence et votre numéro ?'))) return;
      await monAppel('supprimer_besoin', { p_id: id }); return 'Urgence supprimée. Votre numéro a été effacé.';
    },
  };
  panneau.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.terminer) {
      // Artisan gratuit : pas d'avis, le client confirme seulement la fin du travail
      aTerminer = Number(b.dataset.terminer); avecAvis = b.dataset.avis === '1'; formFin.reset(); $('#infoFin').hidden = true;
      $('#blocAvis').hidden = !avecAvis;
      formFin.querySelectorAll('#blocAvis input, #blocAvis textarea').forEach((c) => { c.required = avecAvis; });
      $('#texteFin').textContent = T(avecAvis ? 'Votre avis aide les autres habitants de Bizerte.' : 'Confirmez que l’artisan a fini le travail.');
      $('#boutonFin').textContent = T(avecAvis ? 'Confirmer et publier mon avis' : 'Confirmer la fin du travail');
      fin.showModal(); return;
    }
    const nom = b && Object.keys(ACTIONS).find((a) => b.dataset[a]);
    if (nom) pendant(b, async () => {
      try { const texte = await ACTIONS[nom](Number(b.dataset[nom])); if (texte) { await ouvrir('demandes'); message(info, texte); } } catch (err) { message(info, texteErreur(err), 'erreur'); }
    });
  });
  // Les réponses arrivent sans recharger la page
  setInterval(() => {
    if (!document.hidden && ouvert === 'demandes' && !document.querySelector('dialog[open], .ma-demande details:not(.transfert)[open]')) ouvrir('demandes');
  }, 20000);
  panneau.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    pendant($('button', f), async () => {
      try {
        await monAppel('modifier_client', { p_nom: f.nom.value.trim() });
        Object.assign(moi, { nom: f.nom.value.trim() });
        identite(); message(info, 'Compte enregistré.');
      } catch (err) { message(info, texteErreur(err), 'erreur'); }
    });
  });
  try {
    moi = await quiSuisJe() ?? await versConnexion();
    if (moi.type !== 'client') { localStorage.setItem('artizpro_role', 'artisan'); location.replace('espace.html'); return; }
    identite();
    if (location.hash === '#compte') { mesDemandes = await monAppel('mes_besoins'); compteurs(); }
    alertes.afficher($('#alertes'), 'Soyez prévenu dès qu’un artisan répond');
    ouvrir(location.hash.slice(1));
  } catch (e) { message(info, texteErreur(e), 'erreur'); }
})();

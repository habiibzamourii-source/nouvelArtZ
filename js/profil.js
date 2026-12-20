(async () => {
  const zone = $('#contenu');
  const absent = etatVide('Profil introuvable', 'Ce prestataire n’est plus inscrit ou l’adresse est incorrecte.', '<a class="btn btn-contour" href="recherche.html?type=profils">Voir les prestataires</a>');
  const id = param('id') ?? '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) { zone.innerHTML = absent; return; }
  try {
    const [metiers, [p], services, photos, avis] = await Promise.all([
      chargerMetiers(), appeler('chercher_prestataires', { p_compte: id }),
      appeler('chercher_projets', { p_compte: id, p_limite: 60 }), appeler('galerie_de', { p_compte: id }), appeler('avis_de', { p_compte: id }),
    ]);
    if (!p) { zone.innerHTML = absent; return; }
    p.horaires = lireHoraires(p.horaires);
    document.title = p.nom_entreprise + ' - ArtizPro.tn';
    const jours = JOURS.filter((j) => p.horaires?.[j]);
    zone.innerHTML = `
      <div class="fiche">
        <div>
          <div class="identite">${avatar(p, 'grand')}<div><h1>${esc(p.nom_entreprise)} ${badgePro(p)}</h1>
            <p class="gris" style="margin-top:6px">${esc(p.specialite)}</p>
            <div class="marques">${etoiles(p)}${disponible(p)}${echarpe(p)}</div></div></div>
          ${p.description ? `<h2 class="sous">Présentation</h2><p class="texte">${esc(p.description)}</p>` : ''}
          <h2 class="sous">Services proposés</h2>
          <div class="grille">${services.map((s) => carteService(s, metiers)).join('') || '<p class="gris">Aucun service publié pour le moment.</p>'}</div>
          <h2 class="sous">Avis des clients</h2>
          ${avis.length ? `<p class="petit gris" style="margin-bottom:14px">Chaque avis vient d’un lien envoyé par le prestataire à son client.</p>${listeAvis(avis)}` : '<p class="gris">Pas encore d’avis.</p>'}
          ${photos.length ? `<h2 class="sous">Réalisations</h2><div class="galerie">${photos.map((g) => `<figure><button class="photo" data-photo="${esc(urlImage(g.image))}" aria-label="Agrandir : ${esc(g.titre || 'photo')}"><img src="${esc(urlImage(g.image))}" alt="${esc(g.titre)}" loading="lazy"></button><figcaption>${esc(g.titre)}</figcaption></figure>`).join('')}</div>` : ''}
        </div>
        <aside class="encart">
          <h3>Contacter ${esc(p.nom_entreprise)}</h3>
          ${boutonsContact(p, 'Bonjour, je vous contacte depuis ArtizPro.tn.')}
          ${p.email ? `<a class="lien petit" style="overflow-wrap:anywhere" href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ''}
          ${jours.length ? `<h3 style="margin-top:8px">Horaires</h3><table class="horaires petit">${jours.map((j) => `<tr><th scope="row">${j[0].toUpperCase() + j.slice(1)}</th><td>${esc(p.horaires[j])}</td></tr>`).join('')}</table>` : ''}
          <h3 style="margin-top:8px">Partager ce profil</h3>${boutonsPartage(lienSite('profil-prestataire.html?id=' + p.id), p.nom_entreprise + ', ' + p.specialite + ' :')}
          ${lienSignaler('prestataire', p.id)}
          <p class="petit gris">Inscrit depuis le ${dateTexte(p.cree_le)}</p>
        </aside>
      </div>`;
    const vue = $('#visionneuse');
    zone.addEventListener('click', (e) => {
      const b = e.target.closest('[data-photo]');
      if (b) { $('img', vue).src = b.dataset.photo; vue.showModal(); }
    });
    vue.addEventListener('click', () => vue.close());
    suivreContacts(zone, p.id);
    compter(p.id, 'vue');
  } catch (e) { zone.innerHTML = etatVide('Le profil ne se charge pas', esc(texteErreur(e))); }
})();

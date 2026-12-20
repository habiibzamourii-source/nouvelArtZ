(async () => {
  const zone = $('#contenu');
  const absent = etatVide('Ce service n’est plus disponible', 'Il a été retiré par le prestataire ou l’adresse est incorrecte.', '<a class="btn btn-contour" href="recherche.html">Voir les autres services</a>');
  if (!/^\d+$/.test(param('id') ?? '')) { zone.innerHTML = absent; return; }
  try {
    const [metiers, [s]] = await Promise.all([chargerMetiers(), appeler('chercher_projets', { p_id: Number(param('id')) })]);
    if (!s) { zone.innerHTML = absent; return; }
    const autres = (await appeler('chercher_projets', { p_compte: s.profil_id, p_limite: 5 })).filter((x) => x.id !== s.id).slice(0, 4);
    document.title = s.titre + ' - ArtizPro.tn';
    zone.innerHTML = `
      <div class="fiche">
        <article>
          <a class="lien petit" href="recherche.html?metier=${encodeURIComponent(s.metier)}">${esc(s.metier)}</a>
          <h1 style="margin-top:8px;overflow-wrap:anywhere">${esc(s.titre)}</h1>
          <div class="fiche-image">${imageService(s, metiers)}</div>
          <h2>Description</h2>
          <p class="texte" style="margin-top:12px">${esc(s.description)}</p>
        </article>
        <aside class="encart">
          <div class="montant">${prixTexte(s.prix)}</div>
          <ul class="details">
            ${s.delai ? `<li><i class="fa-solid fa-clock"></i><span>Délai :</span> <span>${esc(s.delai)}</span></li>` : ''}
            <li><i class="fa-solid fa-location-dot"></i>${VILLE}</li>
            <li><i class="fa-solid fa-hand-holding-dollar"></i>Paiement direct au prestataire</li>
          </ul>
          ${boutonsContact(s, `Bonjour, je vous contacte depuis ArtizPro.tn pour votre service « ${s.titre} ».`)}
          <a class="vendeur" href="profil-prestataire.html?id=${s.profil_id}" style="border-top:1px solid var(--ligne);padding-top:16px">
            ${avatar(s)}<span><strong>${esc(s.nom_entreprise)}</strong></span>${badgePro(s)}${etoiles(s)}<span class="lieu lien">Voir le profil</span></a>
          ${disponible(s)}${echarpe(s)}${lienSignaler('projet', s.id)}
        </aside>
      </div>
      ${autres.length ? `<h2 class="sous" style="margin-top:56px">Autres services de ${esc(s.nom_entreprise)}</h2><div class="grille">${autres.map((x) => carteService(x, metiers)).join('')}</div>` : ''}`;
    suivreContacts(zone, s.profil_id);
    compter(s.profil_id, 'vue');
  } catch (e) { zone.innerHTML = etatVide('Le service ne se charge pas', esc(texteErreur(e))); }
})();

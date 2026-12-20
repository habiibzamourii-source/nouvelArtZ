chargerMetiers().then((metiers) => {
  const groupes = {};
  for (const m of metiers) (groupes[m.categorie || 'Autres'] ??= []).push(m);
  $('#catalogue').innerHTML = Object.entries(groupes).map(([categorie, liste]) => `
    <section style="margin-bottom:44px">
      <div class="titre-ligne"><h2>${esc(categorie)}</h2><a class="lien" href="recherche.html?categorie=${encodeURIComponent(categorie)}">Voir les services</a></div>
      <div class="metiers">${liste.map(tuileMetier).join('')}</div>
    </section>`).join('');
}).catch((e) => { $('#catalogue').innerHTML = etatVide('Les métiers ne se chargent pas', esc(texteErreur(e))); });

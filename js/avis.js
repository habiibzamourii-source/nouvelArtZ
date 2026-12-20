(async () => {
  const zone = $('#contenu');
  const lien = location.hash.slice(1);
  try {
    const [l] = lien ? await appeler('lire_lien_avis', { p_lien: lien }) : [];
    if (!l) { zone.innerHTML = etatVide('Ce lien n’est plus valable', 'Il a déjà servi ou il a plus de 60 jours. Demandez-en un autre au prestataire.'); return; }
    if (l.compte_id === session.lire('compte')) { zone.innerHTML = etatVide('Ce lien est pour votre client', 'Vous ne pouvez pas noter votre propre travail.'); return; }
    zone.innerHTML = `<h1>Donner mon avis</h1><p class="gris" style="margin:10px 0 26px"><span>Travail réalisé par</span> <strong>${esc(l.nom_entreprise)}</strong></p>
      <form class="formulaire"><div class="message erreur" role="alert" hidden></div>
        <fieldset class="etoiles"><legend>Votre note</legend>${[5, 4, 3, 2, 1].map((n) => `<input type="radio" name="note" id="n${n}" value="${n}" required><label for="n${n}" aria-label="${n}/5"><i class="fa-solid fa-star"></i></label>`).join('')}</fieldset>
        <label class="champ"><span>Votre avis</span><textarea name="commentaire" minlength="5" maxlength="1000" required placeholder="Le travail, les délais, le prix…"></textarea></label>
        <label class="champ"><span>Votre prénom</span><input name="nom" minlength="2" maxlength="60" required value="${esc(l.client)}"><small>Il sera affiché avec votre avis.</small></label>
        <button class="btn btn-plein">Publier mon avis</button></form>`;
    const f = $('form', zone);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      pendant($('button', f), async () => {
        try {
          const compte = await appeler('donner_avis', { p_lien: lien, p_note: Number(f.note.value), p_commentaire: f.commentaire.value.trim(), p_nom: f.nom.value.trim() });
          zone.innerHTML = etatVide('Merci, votre avis est publié', 'Il aide les autres habitants de Bizerte à bien choisir.', `<a class="btn btn-contour" href="profil-prestataire.html?id=${compte}">Voir le profil</a>`);
        } catch (err) { message($('.message', f), texteErreur(err), 'erreur'); }
      });
    });
  } catch (e) { zone.innerHTML = etatVide('La page ne se charge pas', esc(texteErreur(e))); }
})();

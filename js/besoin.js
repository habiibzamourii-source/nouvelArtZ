(async () => {
  // Un artisan répond aux demandes, il n'en publie pas
  if (session.role() === 'artisan') {
    $('#contenu').innerHTML = etatVide('Réservé aux comptes clients', 'Avec un compte artisan, vous répondez aux urgences des clients. Pour trouver un autre artisan, appelez-le directement.', '<a class="btn btn-plein" href="espace.html#urgences">Voir les urgences des clients</a><a class="btn btn-contour" href="recherche.html">Chercher un artisan</a>');
    return;
  }
  const form = $('#formulaire'), info = $('#info');
  const CHAMPS = ['titre', 'metier', 'description', 'tranche', 'quartier', 'disponibilites', 'delai'];
  const expliquer = () => {
    $('#quiVoit').textContent = form.delai.value === 'urgent'
      ? 'Elle est transférée tout de suite aux artisans Pro du métier, et aux autres après 30 minutes.'
      : 'Elle est transférée tout de suite aux artisans Pro du métier, et aux autres après 24 h.';
  };
  form.delai.forEach((b) => b.addEventListener('change', expliquer));
  form.photos.addEventListener('change', () => {
    $('#apercus').innerHTML = [...form.photos.files].slice(0, 3).map((f) => `<img src="${URL.createObjectURL(f)}" alt="">`).join('');
    if (form.photos.files.length > 3) message(info, 'Seules les 3 premières photos seront envoyées.', 'info');
  });

  // Le texte déjà écrit n'est pas perdu si la personne part se connecter
  const brouillon = {
    garder() { try { sessionStorage.setItem('artizpro_brouillon', JSON.stringify(Object.fromEntries(CHAMPS.map((c) => [c, form[c].value])))); } catch {} },
    reprendre() { try { const b = JSON.parse(sessionStorage.getItem('artizpro_brouillon')); if (b) for (const c of CHAMPS) if (b[c]) form[c].value = b[c]; } catch {} },
    effacer() { try { sessionStorage.removeItem('artizpro_brouillon'); } catch {} },
  };
  $('#dejaInscrit').href = 'connexion.html?suite=besoin.html';
  $('#dejaInscrit').addEventListener('click', () => brouillon.garder());

  let moi = null;
  function montrerCompte() {
    $('#nouveauCompte').hidden = $('#nouveauCompte').disabled = !!moi;
    $('#compteConnu').hidden = !moi;
    if (moi) $('#compteConnu').innerHTML = `<span>Les artisans vous appelleront au</span> <span>${telTexte(moi.telephone)}</span>`;
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await pendant($('button', form), async () => {
      try {
        if (!moi) {
          const tel = lireTelephone(form.telephone.value);
          if (!tel) return message(info, 'Saisissez un numéro tunisien à 8 chiffres.', 'erreur');
          session.ouvrir(await appeler('inscrire_client', { p_nom: form.nom.value.trim(), p_telephone: tel, p_password: form.motdepasse.value }));
          moi = { telephone: tel };
          montrerCompte(); // si la publication échoue ensuite, le compte existe déjà
        }
        const photos = [];
        for (const f of [...form.photos.files].slice(0, 3)) photos.push(await preparerPhoto(f, 900));
        await monAppel('publier_besoin', {
          p_titre: form.titre.value.trim(), p_metier: form.metier.value, p_description: form.description.value.trim(),
          p_delai: form.delai.value, p_tranche: form.tranche.value, p_quartier: form.quartier.value.trim(),
          p_disponibilites: form.disponibilites.value.trim(), p_photos: photos,
        });
        brouillon.effacer();
        declencherAlertes();
        location.href = 'client.html?publiee=1#demandes';
      } catch (err) {
        if (String(err.message).includes('NUMERO_PRIS')) brouillon.garder();
        message(info, texteErreur(err), 'erreur');
      }
    });
  });
  try {
    [moi] = await Promise.all([quiSuisJe(), remplirMetiers(form.metier, 'Choisir')]);
    montrerCompte();
    brouillon.reprendre();
    if (param('metier')) form.metier.value = param('metier');
    if (param('urgent') || !form.delai.value) form.delai.value = 'urgent';
  } catch (e) { message(info, texteErreur(e), 'erreur'); }
  expliquer();
})();

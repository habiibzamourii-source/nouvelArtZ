(async () => {
  const form = $('#formulaire'), info = $('#info');
  if (session.role() === 'artisan') location.replace('espace.html');
  $('#parraine').hidden = !param('parrain');
  let client = null;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tel = client ? client.telephone : lireTelephone(form.telephone.value);
    if (!tel) return message(info, 'Saisissez un numéro tunisien à 8 chiffres.', 'erreur');
    await pendant($('button', form), async () => {
      try {
        const champs = {
          p_nom: form.nom_entreprise.value.trim(), p_specialite: form.specialite.value, p_ville: VILLE,
          p_email: form.email.value.trim(), p_description: form.description.value.trim(),
          p_supporter: false, p_parrain: param('parrain'),
        };
        if (client) {
          await monAppel('devenir_artisan', champs);
          localStorage.setItem('artizpro_role', 'artisan');
        } else session.ouvrir(await appeler('inscrire', { ...champs, p_telephone: tel, p_password: form.motdepasse.value }));
        location.replace(form.pack.value === 'pro' ? 'paiement.html' : 'espace.html?nouveau=1');
      } catch (err) { message(info, texteErreur(err), 'erreur'); }
    });
  });
  try {
    await remplirMetiers(form.specialite, 'Choisir');
    client = session.role() === 'client' ? await quiSuisJe() : null;
    if (client) {
      $('#identifiants').hidden = $('#identifiants').disabled = true;
      $('#transforme').hidden = false;
      form.nom_entreprise.value = client.nom;
    }
  } catch (e) { message(info, texteErreur(e), 'erreur'); }
})();

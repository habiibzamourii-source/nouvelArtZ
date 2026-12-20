(() => {
  const form = $('#formulaire'), info = $('#info');
  if (session.role()) location.replace(session.espace());
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tel = lireTelephone(form.telephone.value);
    if (!tel) return message(info, 'Saisissez un numéro tunisien à 8 chiffres.', 'erreur');
    await pendant($('button', form), async () => {
      try {
        session.ouvrir(await appeler('inscrire_client', { p_nom: form.nom.value.trim(), p_telephone: tel, p_password: form.motdepasse.value }));
        location.replace('client.html');
      } catch (err) { message(info, texteErreur(err), 'erreur'); }
    });
  });
})();

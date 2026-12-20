(() => {
  const form = $('#formulaire'), info = $('#info');
  if ([...form.type.options].some((o) => o.value === param('type'))) form.type.value = param('type');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    await pendant($('button', form), async () => {
      try {
        await appeler('signaler', { p_type: form.type.value, p_cible: (param('cible') ?? '').slice(0, 60), p_motif: form.motif.value, p_details: form.details.value.trim(), p_contact: form.contact.value.trim() });
        $('#contenu').innerHTML = etatVide('Signalement envoyé', 'Merci. Nous allons le vérifier.', '<a class="btn btn-contour" href="index.html">Retour à l’accueil</a>');
      } catch (err) { message(info, texteErreur(err), 'erreur'); }
    });
  });
})();

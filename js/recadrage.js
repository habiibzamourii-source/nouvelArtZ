// Recadrer une photo de profil avant de l'envoyer : on la fait glisser et on zoome dans un cercle.
// Donne une image carrée JPEG, au format enregistré dans la base.
function recadrerPhoto(fichier, taille = 320) {
  return new Promise((resoudre, refuser) => {
    createImageBitmap(fichier, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(fichier)).then((img) => {
      const d = document.createElement('dialog');
      d.className = 'recadrage';
      d.setAttribute('aria-labelledby', 'titreRecadrage');
      d.innerHTML = `<div class="boite">
        <div><h2 id="titreRecadrage">Cadrer votre photo</h2><p class="gris petit">Faites glisser la photo et zoomez pour bien centrer votre visage.</p></div>
        <div class="cadre" tabindex="0" aria-label="Zone de cadrage. Flèches pour déplacer, plus et moins pour zoomer."><canvas></canvas></div>
        <label class="zoom"><i class="fa-solid fa-image" aria-hidden="true"></i><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><i class="fa-solid fa-image fa-lg" aria-hidden="true"></i></label>
        <div class="actions"><button class="btn btn-plein" type="button" data-ok>Utiliser cette photo</button><button class="btn" type="button" data-annuler>Annuler</button></div>
      </div>`;
      document.body.append(d);
      const cadre = d.querySelector('.cadre'), toile = d.querySelector('canvas'), ctx = toile.getContext('2d'), zoom = d.querySelector('[type=range]');
      const S = Math.min(300, window.innerWidth - 72), dpr = window.devicePixelRatio || 1;
      Object.assign(toile, { width: S * dpr, height: S * dpr });
      Object.assign(toile.style, { width: S + 'px', height: S + 'px' });
      cadre.style.width = cadre.style.height = S + 'px';
      const base = S / Math.min(img.width, img.height);
      let z = 1, x = 0, y = 0;

      const borner = () => {
        const k = base * z, mx = Math.max(0, (img.width * k - S) / 2), my = Math.max(0, (img.height * k - S) / 2);
        x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
      };
      const dessiner = (c, cote) => {
        const r = cote / S, k = base * z * r, w = img.width * k, h = img.height * k;
        c.fillStyle = '#fff'; c.fillRect(0, 0, cote, cote);
        c.drawImage(img, cote / 2 - w / 2 + x * r, cote / 2 - h / 2 + y * r, w, h);
      };
      const peindre = () => { borner(); dessiner(ctx, S * dpr); zoom.value = z; };
      const zoomer = (n) => { z = Math.min(4, Math.max(1, n)); peindre(); };

      // Glisser avec un doigt ou la souris, pincer avec deux doigts
      const doigts = new Map();
      let ecart = 0, zDepart = 1;
      const distance = () => { const [a, b] = [...doigts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      cadre.addEventListener('pointerdown', (e) => {
        cadre.setPointerCapture(e.pointerId); doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (doigts.size === 2) { ecart = distance(); zDepart = z; }
      });
      cadre.addEventListener('pointermove', (e) => {
        const avant = doigts.get(e.pointerId);
        if (!avant) return;
        const maintenant = { x: e.clientX, y: e.clientY };
        doigts.set(e.pointerId, maintenant);
        if (doigts.size === 1) { x += maintenant.x - avant.x; y += maintenant.y - avant.y; peindre(); }
        else if (doigts.size === 2 && ecart) zoomer(zDepart * distance() / ecart);
      });
      const lacher = (e) => { doigts.delete(e.pointerId); if (doigts.size < 2) ecart = 0; };
      cadre.addEventListener('pointerup', lacher);
      cadre.addEventListener('pointercancel', lacher);
      cadre.addEventListener('wheel', (e) => { e.preventDefault(); zoomer(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08)); }, { passive: false });
      cadre.addEventListener('keydown', (e) => {
        const pas = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
        if (pas) { e.preventDefault(); x += pas[0]; y += pas[1]; peindre(); }
        if (e.key === '+' || e.key === '=') zoomer(z * 1.1);
        if (e.key === '-') zoomer(z / 1.1);
      });
      zoom.addEventListener('input', () => zoomer(Number(zoom.value)));

      const fermer = (resultat) => { d.close(); d.remove(); img.close?.(); resoudre(resultat); };
      d.querySelector('[data-annuler]').addEventListener('click', () => fermer(null));
      d.addEventListener('cancel', (e) => { e.preventDefault(); fermer(null); });
      d.querySelector('[data-ok]').addEventListener('click', () => {
        const sortie = Object.assign(document.createElement('canvas'), { width: taille, height: taille });
        dessiner(sortie.getContext('2d'), taille);
        fermer(sortie.toDataURL('image/jpeg', .82));
      });
      peindre();
      d.showModal();
      cadre.focus();
    }).catch(() => refuser(new Error('PHOTO')));
  });
}

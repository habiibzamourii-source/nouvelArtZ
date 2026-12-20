// Envoie les notifications en attente. À coller dans Supabase > Edge Functions, sous le nom "alerter".
// Aucun réglage : les clés de signature sont créées à la première utilisation.

const URL_BASE = Deno.env.get("SUPABASE_URL")!;
const CLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CONTACT = "mailto:contact@artizpro.tn";

const entetes = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

type Alerte = {
  endpoint: string; p256dh: string; auth: string; langue: "fr" | "ar";
  type: "demande" | "reponse" | "choix"; titre: string; metier: string; urgent: boolean;
};

async function base(fonction: string, args: Record<string, unknown> = {}) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/${fonction}`, {
    method: "POST",
    headers: { apikey: CLE, Authorization: `Bearer ${CLE}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Error(`${fonction} ${r.status} ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// ---- Encodage
const texte = new TextEncoder();
const b64 = (o: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(o))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const octets = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
function coller(...t: Uint8Array[]) {
  const r = new Uint8Array(t.reduce((n, x) => n + x.length, 0));
  let i = 0;
  for (const x of t) { r.set(x, i); i += x.length; }
  return r;
}

// ---- Clés de signature (VAPID)
async function cles() {
  let [c] = await base("lire_cles_push");
  if (!c) {
    const paire = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    await base("garder_cles_push", {
      p_publique: b64(await crypto.subtle.exportKey("raw", paire.publicKey)),
      p_privee: await crypto.subtle.exportKey("jwk", paire.privateKey),
    });
    [c] = await base("lire_cles_push");
  }
  return c as { publique: string; privee: JsonWebKey };
}

async function signature(endpoint: string, c: { publique: string; privee: JsonWebKey }) {
  const cle = await crypto.subtle.importKey("jwk", c.privee, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const corps = [
    { typ: "JWT", alg: "ES256" },
    { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: CONTACT },
  ].map((o) => b64(texte.encode(JSON.stringify(o)))).join(".");
  const s = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, cle, texte.encode(corps));
  return `vapid t=${corps}.${b64(s)}, k=${c.publique}`;
}

// ---- Chiffrement du message pour le téléphone (RFC 8291, aes128gcm)
async function deriver(sel: Uint8Array, secret: Uint8Array, info: Uint8Array, longueur: number) {
  const k = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sel, info }, k, longueur * 8));
}
async function chiffrer(message: string, p256dh: string, auth: string) {
  const client = octets(p256dh);
  const cleClient = await crypto.subtle.importKey("raw", client, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const paire = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const serveur = new Uint8Array(await crypto.subtle.exportKey("raw", paire.publicKey));
  const partage = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: cleClient }, paire.privateKey, 256));
  const ikm = await deriver(octets(auth), partage, coller(texte.encode("WebPush: info\0"), client, serveur), 32);
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const cek = await deriver(sel, ikm, texte.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await deriver(sel, ikm, texte.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const clair = coller(texte.encode(message), new Uint8Array([2]));
  const code = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, clair));
  return coller(sel, new Uint8Array([0, 0, 16, 0, serveur.length]), serveur, code);
}

// ---- Textes. Jamais de numéro ni de nom : l'écran verrouillé est visible par tous.
function message(a: Alerte) {
  const ar = a.langue === "ar";
  if (a.type === "reponse") return { titre: ar ? "رد عليك حرفي" : "Un artisan vous a répondu", corps: a.titre, url: "client.html#demandes" };
  if (a.type === "choix") return { titre: ar ? "اختارك الحريف" : "Le client vous a choisi", corps: a.titre, url: "espace.html#interventions" };
  return a.urgent
    ? { titre: ar ? "حالة عاجلة جديدة" : `Nouvelle urgence : ${a.metier}`, corps: a.titre, url: "espace.html#urgences" }
    : { titre: ar ? "طلب جديد" : `Nouvelle demande : ${a.metier}`, corps: a.titre, url: "espace.html#demandes" };
}

async function envoyer(a: Alerte, c: { publique: string; privee: JsonWebKey }) {
  const r = await fetch(a.endpoint, {
    method: "POST",
    headers: {
      Authorization: await signature(a.endpoint, c),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: a.urgent ? "3600" : "86400",
      Urgency: a.urgent || a.type !== "demande" ? "high" : "normal",
    },
    body: await chiffrer(JSON.stringify(message(a)), a.p256dh, a.auth),
  });
  if (r.status === 404 || r.status === 410) await base("oublier_push", { p_endpoint: a.endpoint }); // appareil désinscrit
  else if (!r.ok) console.error("notification refusée", r.status, await r.text());
  return r.ok;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: entetes });
  try {
    const c = await cles();
    const alertes: Alerte[] = await base("prendre_alertes");
    const resultats = await Promise.allSettled(alertes.map((a) => envoyer(a, c)));
    const envoyees = resultats.filter((x) => x.status === "fulfilled" && x.value).length;
    return new Response(JSON.stringify({ envoyees }), { headers: entetes });
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ erreur: "erreur_serveur" }), { status: 500, headers: entetes });
  }
});

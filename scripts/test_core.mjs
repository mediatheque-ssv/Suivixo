// Tests rapides de la logique métier : node scripts/test_core.mjs
import assert from "node:assert/strict";
import * as C from "../assets/core.js";

let ok = 0;
const t = (nom, f) => { try { f(); ok++; } catch (e) { console.error(`✗ ${nom}\n  ${e.message}`); process.exitCode = 1; } };

t("clé de titre", () => {
  assert.equal(C.cleTitre("Atelier des sorciers (L')"), C.cleTitre("L'atelier des sorciers"));
  assert.equal(C.cleTitre("Yotsuba & !"), C.cleTitre("Yotsuba"));
  assert.equal(C.cleTitre("Kaiju n° 8"), C.cleTitre("Kaiju n°8"));
  assert.notEqual(C.cleTitre("Les Enfants de la baleine"), C.cleTitre("Enfants loups"));
});
t("titre naturel", () => {
  assert.equal(C.titreNaturel("Atelier des sorciers (L')"), "L'Atelier des sorciers");
  assert.equal(C.titreNaturel("Château solitaire dans le miroir (Le)"), "Le Château solitaire dans le miroir");
  assert.equal(C.titreNaturel("Library wars\nLove & War"), "Library wars : Love & War");
});
t("listes de tomes", () => {
  assert.equal(C.listeCompacte([1, 2, 3, 5, 7, 8]), "1-3, 5, 7-8");
  assert.deepEqual(C.lireListe("1-3,5 ; 7"), [1, 2, 3, 5, 7]);
});
t("cellule tome d'Orphée", () => {
  assert.deepEqual(C.parseTome("Tome : 12").nums, [12]);
  assert.deepEqual(C.parseTome("Tome : 1\n1").nums, [1]);
  assert.deepEqual(C.parseTome("Tome : 1-2").nums, [1, 2]);
  assert.deepEqual(C.parseTome("Tome : Tome 4").nums, [4]);
  assert.equal(C.parseTome("Tome : One shot").type, "oneshot");
  assert.equal(C.parseTome("Tome : HS").type, "hs");
  assert.deepEqual(C.parseTome("Tome :", "Blue giant 3").nums, [3]);
  assert.equal(C.parseTome("Tome :", "Erased").type, "inconnu");
});
t("lecture d'un export Orphée", () => {
  const rows = [
    ["Édition Orphée"], [],
    ["Radiant", null, null, null, null, "Tome : 1", null, null, null, "Radiant 1", null, null, null, null, null, null, "Valente", null, null, null, null, null, null, null, "Ankama"],
    ["Servon-sur-Vilaine", null, "M RAD 1", null, null, "Disponible", null, "Ado", null, null, null, "CS1: Manga", null, null, null, null, null, null, null, null, null, null, "Nb prêts total : 12"],
    ["Chateaugiron", null, "M RAD 1", null, null, "Perdu", null, "Ado", null, null, null, null, null, null, null, null, null, null, null, null, null, null, "Nb prêts total : 3"],
    ["Radiant", null, null, null, null, "Tome : 2", null, null, null, "Radiant 2"],
    ["Chateaugiron", null, "M RAD 2", null, null, "Emprunté", null, "Ado", null, null, null, null, null, null, null, null, null, null, null, null, null, null, "Nb prêts total : 5"],
  ];
  const { exemplaires } = C.lireExportOrphee(rows);
  assert.equal(exemplaires.length, 3);
  const series = [{ id: "radiant", titre: "Radiant" }];
  const r = C.construireFonds(exemplaires, series, { date: "2026-10-23" });
  assert.deepEqual(r.fonds.series.radiant.tomes, { "Servon-sur-Vilaine": [1], Chateaugiron: [2] });
  assert.equal(r.fonds.series.radiant.retires.length, 1);
  assert.equal(r.stats.series.radiant.prets["Servon-sur-Vilaine"], 12);
  assert.equal(r.stats.series.radiant.empruntes.Chateaugiron, 1);
  // prêts par tome : [prêts, exemplaires] ; l'exemplaire perdu ne compte pas
  assert.deepEqual(r.stats.series.radiant.parTome["Servon-sur-Vilaine"], { 1: [12, 1] });
  assert.deepEqual(r.stats.series.radiant.parTome.Chateaugiron, { 2: [5, 1] });
  assert.equal(r.nouvelles.length, 0);
});
t("export Orphée avec lignes vides et sauts de page", () => {
  const vide = Array(27).fill(null);
  const rows = [
    [null, "Séries romans jeunesse et ados"], vide, ["Pour effectuer une recherche : CTRL+F"],
    [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, "Nombre de notices bibliographiques: 1\nNombre de documents: 3"],
    ["Dog Signal", null, null, null, null, "Tome : 1", null, null, null, "Dog Signal 1"], vide,
    ["Servon-sur-Vilaine", null, "M DOG 1", null, null, "Disponible", null, "Ado", null, null, null, null, null, null, null, null, null, null, null, null, null, null, "Nb prêts total : 2"], vide,
    [null, null, null, "Page 1 of 2"], vide,
    ["Noyal-sur-Vilaine", null, "M DOG 1", null, null, "Emprunté", null, "Ado", null, null, null, null, null, null, null, null, null, null, null, null, null, null, "Nb prêts total : 4"], vide,
    ["Dog Signal", null, null, null, null, "Tome :", null, null, null, "Dog Signal"], vide,
    ["Servon-sur-Vilaine", null, "M DOG 4", null, null, "Disponible", null, "Ado", null, null, null, null, null, null, null, null, null, null, null, null, null, null, "Nb prêts total : 1"],
  ];
  const { exemplaires, annonce } = C.lireExportOrphee(rows);
  assert.equal(exemplaires.length, 3);
  assert.equal(annonce, 3);
  assert.equal(C.dateFrancaise("Le 23 octobre 2026"), "2026-10-23");
  assert.equal(C.dateFrancaise("Le 1er août 2025"), "2025-08-01");
  const r = C.construireFonds(exemplaires, [{ id: "dog-signal", titre: "Dog Signal" }]);
  assert.deepEqual(r.fonds.series["dog-signal"].tomes, { "Servon-sur-Vilaine": [1, 4], "Noyal-sur-Vilaine": [1] });
  assert.equal(r.fonds.anomalies.length, 0);
});
t("état de parution", () => {
  const s = { titre: "X" };
  const fini = { anilist: { statut: "FINISHED", volumes: 22 }, bnf: { dernier: 22, dateDernier: "2024-05" } };
  assert.equal(C.infosParution(s, fini).etat, "Terminée");
  const enCours = { anilist: { statut: "FINISHED", volumes: 22 }, bnf: { dernier: 18, dateDernier: new Date().toISOString().slice(0, 7) } };
  const i = C.infosParution(s, enCours);
  assert.equal(i.etat, "En cours");
  assert.equal(i.aVenir, 4);
  const arrete = { anilist: { statut: "FINISHED", volumes: 22 }, bnf: { dernier: 12, dateDernier: "2019-01" } };
  assert.equal(C.infosParution(s, arrete).etat, "Arrêtée en France ?");
  assert.equal(C.infosParution({ titre: "X", ancien: { total: 5, etat: "Terminée" } }, null).parus, 5);
  assert.equal(C.infosParution({ titre: "X", manuel: { parus: 9, etat: "En cours" } }, fini).parus, 9);
  // Manga-News plus à jour que la BnF
  assert.equal(C.infosParution({ titre: "X" }, { bnf: { dernier: 8, tomes: "1-8" }, mangaNews: { tomes: 12 } }).parus, 12);
  assert.equal(C.infosParution({ titre: "X" }, { bnf: { dernier: 8, tomes: "1-8" }, mangaNews: { tomes: 12 } }).sourceParus, "mangaNews");
  // le réseau a le tome 10 alors que la BnF s'arrête à 8 : 10 tomes sont parus
  const monaLisa = { anilist: { statut: "FINISHED", volumes: 10 }, bnf: { dernier: 8, tomes: "1-8", dateDernier: "2024-09" } };
  const i2 = C.infosParution({ titre: "X" }, monaLisa, Date.now(), 10);
  assert.equal(i2.parus, 10);
  assert.equal(i2.sourceParus, "reseau");
  assert.equal(i2.etat, "Terminée");
  // numéro aberrant (« 202 » lu dans « 2024 ») écarté
  assert.equal(C.dernierBnf({ dernier: 202, tomes: "1-8,202" }), 8);
  assert.equal(C.dernierBnf({ dernier: 35, tomes: "35" }), 35);
  assert.equal(C.dernierBnf({ dernier: 17, tomes: "1-3,9,17" }), 17);
});
t("fiche Manga-News", () => {
  const s = { titre: "Boruto" };
  const maintenant = Date.parse("2026-10-23");
  // Boruto : la BnF n'a que 18 tomes, la fiche dit VF 20 (Terminé), VO 20 (Terminé)
  const boruto = { anilist: { statut: "FINISHED", volumes: 20 }, bnf: { dernier: 18, tomes: "1-18", dateDernier: "2023-01" },
    mangaNews: { tomes: 20, editeur: "Kana", url: "u" }, mangaNewsFiche: { url: "u", vf: 20, vfStatut: "Terminé", vo: 20, voStatut: "Terminé" } };
  const b = C.infosParution(s, boruto, maintenant);
  assert.equal(b.parus, 20); assert.equal(b.etat, "Terminée"); assert.equal(b.sourceEtat, "mangaNews"); assert.equal(b.doute, false);
  assert.equal(C.statutSerie([...Array(20)].map((_, i) => i + 1), b).cle, "finie");
  // Spy x Family : 16 parus, 17 annoncé le 12/11, 17 au Japon
  const spy = { anilist: { statut: "RELEASING" }, bnf: { dernier: 16, dateDernier: "2026-05" }, mangaNews: { tomes: 16, url: "u" },
    mangaNewsFiche: { url: "u", vf: 16, vfStatut: "En cours", vo: 17, voStatut: "En cours", vfDernier: 16, vfDernierDate: "2026-06-04", vfProchain: 17, vfProchainDate: "2026-11-12" } };
  const sp = C.infosParution(s, spy, maintenant);
  assert.equal(sp.parus, 16); assert.equal(sp.totalVO, 17); assert.equal(sp.aVenir, 1); assert.equal(sp.etat, "En cours");
  assert.deepEqual(sp.prochain, { tome: 17, date: "2026-11-12" });
  // une fois la date passée, le tome 17 compte comme paru sans attendre la prochaine lecture
  const apres = C.infosParution(s, spy, Date.parse("2026-11-20"));
  assert.equal(apres.parus, 17); assert.equal(apres.prochain, null);
  // le compte VF inclut un tome annoncé : on prend le dernier paru
  const annonce = { mangaNewsFiche: { url: "u", vf: 9, vfStatut: "En cours", vfDernier: 8 }, mangaNews: { tomes: 9, url: "u" } };
  assert.equal(C.infosParution(s, annonce, maintenant).parus, 8);
  // fiche d'une autre édition (autre éditeur) : ignorée
  const autre = { anilist: { statut: "FINISHED", volumes: 20 }, mangaNews: { tomes: 10, editeurDifferent: true, url: "u" },
    mangaNewsFiche: { url: "u", vf: 10, vfStatut: "Terminé" }, bnf: { dernier: 20, dateDernier: "2024-01" } };
  assert.equal(C.infosParution(s, autre, maintenant).parus, 20);
  // abandonnée en France
  const stop = { mangaNews: { tomes: 6, url: "u" }, mangaNewsFiche: { url: "u", vf: 6, vfStatut: "Abandonné", vo: 14, voStatut: "Terminé" } };
  assert.equal(C.statutSerie([1, 2, 3, 4, 5, 6], C.infosParution(s, stop, maintenant)).cle, "abandonnee");
  assert.equal(C.etatMangaNews("Stoppé"), "Abandonnée");
  // Pokémon X/Y : terminée en 6 tomes ; le « dernier paru » (tome 4) est une réimpression
  const xy = { mangaNews: { tomes: 6, url: "u" }, mangaNewsFiche: { url: "u", vf: 6, vfStatut: "Terminé", vfDernier: 4, vfDernierDate: "2026-10-08" } };
  assert.equal(C.infosParution(s, xy, maintenant).parus, 6);
  const reimp = { mangaNews: { tomes: 12, url: "u" }, mangaNewsFiche: { url: "u", vf: 12, vfStatut: "En cours", vfDernier: 3 } };
  assert.equal(C.infosParution(s, reimp, maintenant).parus, 12);
  // Mona Lisa : fiche « VF 9 (En cours) », VO 10 terminée, le réseau a le tome 10 : la série est terminée
  const ml = { mangaNews: { tomes: 9, url: "u" }, mangaNewsFiche: { url: "u", vf: 9, vfStatut: "En cours", vo: 10, voStatut: "Terminé", vfDernier: 9 } };
  const m = C.infosParution(s, ml, maintenant, 10);
  assert.equal(m.parus, 10); assert.equal(m.etat, "Terminée");
  assert.equal(C.infosParution(s, ml, maintenant, 9).etat, "En cours");
  // webtoon : fiche sans état, mais un tome paru il y a 5 mois : en cours
  const wt = { mangaNews: { tomes: 4, url: "u" }, mangaNewsFiche: { url: "u", lu: false, vfDernierDate: "2026-06-03" } };
  const w = C.infosParution(s, wt, maintenant);
  assert.equal(w.parus, 4); assert.equal(w.etat, "En cours"); assert.equal(w.sourceEtat, "recent");
  assert.equal(C.infosParution(s, wt, Date.parse("2027-09-01")).etat, null);
  // Aria : terminée en France (7 tomes), un tome 8 annoncé (hors-série) n'est ni compté ni affiché
  const aria = { mangaNews: { tomes: 7, url: "u" }, mangaNewsFiche: { url: "u", vf: 7, vfStatut: "Terminé", vo: 7, voStatut: "Terminé", vfDernier: 7, vfProchain: 8, vfProchainDate: "2027-02-18" } };
  const ar = C.infosParution(s, aria, Date.parse("2027-03-01"));
  assert.equal(ar.parus, 7); assert.equal(ar.prochain, null); assert.equal(ar.etat, "Terminée");
  // page indiquée à la main (ancien Excel) : seule sa fiche compte, sauf si elle a disparu
  const lien = { titre: "X", liens: { mangaNews: "index.php/serie/X-Kana" } };
  const fl = { mangaNews: { tomes: 3, url: "https://www.manga-news.com/index.php/serie/X" }, mangaNewsFiche: { url: "https://www.manga-news.com/index.php/serie/X-Kana", vf: 7, vfStatut: "En cours" } };
  assert.equal(C.infosParution(lien, fl, maintenant).parus, 7);
  fl.mangaNewsFiche = { url: "https://www.manga-news.com/index.php/serie/X", vf: 5, vfStatut: "En cours" };
  assert.equal(C.ficheMangaNews(lien, fl), null);
  fl.mangaNewsFiche.secours = true;
  assert.equal(C.infosParution(lien, fl, maintenant).parus, 5);
  assert.equal(C.etatMangaNews("En pause"), "En pause");
});
t("œuvres sans série dans Orphée (colonne A vide)", () => {
  const ex = (bib, cote, prets) => [bib, null, cote, null, null, "Disponible", null, "Jeunesse", null, null, null, null, null, null, null, null, null, null, null, null, null, null, `Nb prêts total : ${prets}`];
  const titre = (a, tome, album) => [a, null, null, null, null, tome, null, null, null, album];
  const rows = [
    titre("Zozo zombie", "Tome : 9", "Zozo zombie"), ex("Noyal-sur-Vilaine", "M ZOZ T9", 35),
    titre(null, "Tome :", "Les trois mousquetaires"), ex("Ossé", "BDE RUS", 8),
    titre(null, "Tome :", "EKEKO"), ex("Servon-sur-Vilaine", "M EKE 3", 6),
    titre(null, "Tome :", "EKEKO"), ex("Servon-sur-Vilaine", "M EKE 1", 9),
    titre(null, "Tome :", "Errances d'Emanon"), ex("Servon-sur-Vilaine", "M EMA 2", 4),
    titre(null, "Tome :", "Le  livre de la jungle"), ex("St-Aubin du Pavail", "M LIV", 16),
  ];
  const { exemplaires } = C.lireExportOrphee(rows);
  assert.equal(exemplaires.length, 6);
  const r = C.construireFonds(exemplaires, [{ id: "zozo-zombie", titre: "Zozo zombie" }]);
  // le tome 9 de Zozo zombie n'est qu'à Noyal (avant : dans toutes les médiathèques)
  assert.deepEqual(r.fonds.series["zozo-zombie"].tomes, { "Noyal-sur-Vilaine": [9] });
  const nouv = Object.fromEntries(r.nouvelles.map((s) => [s.titre, s]));
  assert.equal(nouv["Les trois mousquetaires"].type, "One shot");
  assert.deepEqual(r.fonds.series[nouv["Les trois mousquetaires"].id].tomes, { "Ossé": [1] });
  assert.deepEqual(r.fonds.series[nouv["EKEKO"].id].tomes, { "Servon-sur-Vilaine": [1, 3] });
  // un livre à part numéroté par sa cote reste un one shot
  assert.equal(nouv["Errances d'Emanon"].type, "One shot");
  assert.deepEqual(r.fonds.series[nouv["Errances d'Emanon"].id].tomes, { "Servon-sur-Vilaine": [1] });
  assert.equal(nouv["EKEKO"].type, "Série");
  assert.equal(r.fonds.anomalies.length, 0);
  // import suivant : la série EKEKO existe déjà, ses numéros de cote comptent toujours
  const r2 = C.construireFonds(exemplaires, [{ id: "zozo-zombie", titre: "Zozo zombie" }, { id: "ekeko", titre: "EKEKO", type: "Série" }]);
  assert.deepEqual(r2.fonds.series.ekeko.tomes, { "Servon-sur-Vilaine": [1, 3] });
  assert.equal(r2.fonds.anomalies.length, 0);
  // un tome catalogué sans série, mais « T » dans la cote (« MA ASS T20 », « BDE FUJ T.13 ») : son numéro
  const seul = C.lireExportOrphee([titre(null, "Tome :", "Assassination classroom"), ex("Domloup", "MA  ASS  T20", 2),
    titre(null, "Tome :", "Les quatre frères Yuzuki"), ex("Ossé", "BDE FUJ T.13", 1)]).exemplaires;
  const r3 = C.construireFonds(seul, [{ id: "ac", titre: "Assassination classroom", type: "Série" }, { id: "y", titre: "Les quatre frères Yuzuki", type: "Série" }]);
  assert.deepEqual(r3.fonds.series.ac.tomes, { "Domloup": [20] });
  assert.deepEqual(r3.fonds.series.y.tomes, { "Ossé": [13] });
});
t("BD et romans : état présumé, titres sans numéro, genre d'Orphée", () => {
  const s = { titre: "X" };
  const maintenant = Date.parse("2026-10-28");
  const recent = { bnf: { dernier: 9, tomes: "1-9", dateDernier: "2026-03" } };
  const ancien = { bnf: { dernier: 6, tomes: "1-6", dateDernier: "2019-05" } };
  assert.equal(C.infosParution(s, recent, maintenant, 0, { presumer: true }).etat, "En cours");
  const a = C.infosParution(s, ancien, maintenant, 0, { presumer: true });
  assert.equal(a.etat, "Terminée"); assert.equal(a.sourceEtat, "ancien");
  assert.equal(C.infosParution(s, ancien, maintenant).etat, null); // mangas : on ne présume pas
  // Boule et Bill : la BnF s'arrête au tome 27 (1999), Servon a le tome 40 : pas « terminée »
  const bb = C.infosParution(s, { bnf: { dernier: 27, tomes: "1-27", dateDernier: "1999-09" } }, maintenant, 40, { presumer: true });
  assert.equal(bb.parus, 40); assert.equal(bb.etat, "En cours"); assert.equal(bb.sourceEtat, "presume");
  const ex = (cote, album, genre) => ["Servon-sur-Vilaine", null, cote, null, null, "Disponible", null, "Jeunesse", null, null, null, null, null, null, `CS2: ${genre}`, null, null, null, null, null, null, null, "Nb prêts total : 3"];
  const rows = [
    ["Le clan du chaudron", null, null, null, null, "Tome :", null, null, null, "Le concours de mocheté"], ex("ER CLA", "", "Humour"),
    ["Le clan du chaudron", null, null, null, null, "Tome :", null, null, null, "La chasse au crapaud-vomi"], ex("ER CLA", "", "Humour"),
    ["Le clan du chaudron", null, null, null, null, "Tome : 1", null, null, null, "Le clan du chaudron 1"], ex("ER CLA 1", "", "Non renseigné"),
  ];
  const r = C.construireFonds(C.lireExportOrphee(rows).exemplaires, [{ id: "clan", titre: "Le clan du chaudron" }]);
  assert.deepEqual(r.fonds.series.clan.tomes, { "Servon-sur-Vilaine": [1] });
  assert.deepEqual(r.fonds.series.clan.sansNumero, { "Servon-sur-Vilaine": ["Le concours de mocheté", "La chasse au crapaud-vomi"] });
  assert.equal(r.fonds.series.clan.genreOrphee, "Humour");
});
t("statut de la série", () => {
  const info = { parus: 5, etat: "Terminée" };
  assert.equal(C.statutSerie([1, 2, 3, 4, 5], info).cle, "finie");
  assert.equal(C.statutSerie([1, 2], info).cle, "completer");
  assert.equal(C.statutSerie([1, 2], { parus: 5, etat: "En cours" }).cle, "continuer");
  assert.equal(C.statutSerie([1, 2, 3, 4, 5], { parus: 5, etat: "En cours" }).cle, "attente");
  assert.equal(C.statutSerie([1], { parus: null, etat: null }).cle, "verifier");
  assert.equal(C.statutSerie([1, 2, 3, 4, 5, 6, 7, 8], { parus: 8, etat: "Arrêtée en France ?", doute: true }).cle, "verifier");
});
t("ISBN dans l'export (à la place du public)", () => {
  assert.equal(C.isbnValide("978-2-205-07276-1"), "9782205072761");
  assert.equal(C.isbnValide("2-205-02189-3"), "9782205021899");
  assert.equal(C.isbnValide("228009214X"), "9782280092142");
  assert.equal(C.isbnValide("30327000149238"), null); // code-barre d'exemplaire
  assert.equal(C.isbnValide("978-2-205-07276-2"), null); // clé fausse
  assert.equal(C.isbnValide("Jeunesse"), null);
  assert.equal(C.isbnValide("2-205-00585-1"), "9782205005851"); // ISBN-13 noté sans « 978- »
  assert.equal(C.isbnValide("2-211-06075-5"), null); // faute de frappe
  assert.equal(C.isbnValide("978-2-8001-3918-0\n979-10-347-4212-7"), "9782800139180"); // deux ISBN
  assert.equal(C.isbnValide("978-2-8189-0036-9; 9782298086911"), "9782818900369");
  assert.equal(C.isbnValide("2-84420-181-4 (Po"), "9782844201812");
  assert.equal(C.isbnValide("978-2-8189--2203-"), null);
  assert.equal(C.isbnValide("Nb prêts total : 12"), null);
  const ex = (cote, isbn, statut = "Disponible") => ["Servon-sur-Vilaine", null, cote, null, null, statut, null, isbn, null, null, null, "CS1: BD", null, null, "CS2: Non renseigné", null, null, null, null, null, null, null, "Nb prêts total : 3", null, null, null, "30327000149238"];
  const rows = [
    ["Achille Talon", null, null, null, null, "Tome : 1", null, null, null, "Achille Talon est un homme moderne", null, null, null, null, null, null, "Fabcaro", null, null, null, null, null, null, null, "Dargaud"],
    ex("BD ACH", "978-2-205-07276-1"), ex("BD ACH", "2-205-02189-3", "Perdu"),
    ["Achille Talon", null, null, null, null, "Tome : 29", null, null, null, "Achille Talon a un gros nez !"], ex("BD ACH", "2-205-02189-3"),
    ["Achille Talon", null, null, null, null, "Tome :", null, null, null, "Hors-série sans numéro"], ex("BD ACH", "978-2-205-05202-2"),
  ];
  const l = C.lireExportOrphee(rows);
  assert.equal(l.exemplaires[0].isbn, "9782205072761");
  assert.equal(l.exemplaires[0].public, ""); // la colonne H contient l'ISBN, pas le public
  const f = C.construireFonds(l.exemplaires, [{ id: "achille-talon", titre: "Achille Talon" }]).fonds.series["achille-talon"];
  assert.deepEqual(f.isbn, { 1: "9782205072761", 29: "9782205021899" });
  assert.deepEqual(f.isbnSansNumero, ["9782205052022"]);
  // exemplaires en rayon, avec l'ISBN tel qu'écrit dans Orphée et le code-barre (pas le retiré)
  assert.deepEqual(f.exemplaires["Servon-sur-Vilaine"].map((x) => [x.t, x.i]), [[1, "978-2-205-07276-1"], [29, "2-205-02189-3"], ["Hors-série sans numéro", "978-2-205-05202-2"]]);
  assert.equal(f.exemplaires["Servon-sur-Vilaine"][0].c, "30327000149238");
  assert.deepEqual(C.isbnDe("978-2-8001-3918-0\n979-10-347-4212-7"), { isbn: "9782800139180", brut: "978-2-8001-3918-0" });
  // ancien export, public en colonne H : rien ne change
  const vieux = C.lireExportOrphee([rows[0], ex("BD ACH", "Jeunesse")]).exemplaires[0];
  assert.equal(vieux.public, "Jeunesse"); assert.equal(vieux.isbn, undefined);
});
t("titre sans série rattaché à une série", () => {
  const ex = (cote) => ["Servon-sur-Vilaine", null, cote, null, null, "Disponible", null, "2-227-73823-5", null, null, null, "CS1: Roman", null, null, "CS2: Non renseigné", null, null, null, null, null, null, null, "Nb prêts total : 3"];
  const rows = [[null, null, null, null, null, "Tome :", null, null, null, "Abominables bonshommes de neige"], ex("ER STI A")];
  const lus = C.lireExportOrphee(rows).exemplaires;
  const cdp = { id: "chair-de-poule", titre: "Chair de Poule", type: "Série", alias: ["Abominables bonshommes de neige"] };
  let f = C.construireFonds(lus, [cdp]).fonds.series["chair-de-poule"];
  assert.deepEqual(f.tomes["Servon-sur-Vilaine"] || [], []); // pas de « tome 1 »
  assert.deepEqual(f.sansNumero, { "Servon-sur-Vilaine": ["Abominables bonshommes de neige"] });
  assert.equal(f.oneShot, undefined);
  f = C.construireFonds(lus, [{ ...cdp, numeros: { "Abominables bonshommes de neige": 38 } }]).fonds.series["chair-de-poule"];
  assert.deepEqual(f.tomes, { "Servon-sur-Vilaine": [38] });
  // sans rattachement : toujours un titre unique
  const r = C.construireFonds(lus, []);
  assert.equal(r.nouvelles[0].type, "One shot");
});
t("édition choisie à la main (Card Captor Sakura Deluxe)", () => {
  const s = { id: "ccs", titre: "Card Captor Sakura", liens: { mangaNews: "index.php/manga/Card-Captor-Sakura-Edition-Deluxe/vol-1" } };
  const enr = { bnf: { dernier: 12, tomes: "1-12" }, anilist: { statut: "FINISHED", volumes: 12 },
    mangaNewsFiche: { url: "https://www.manga-news.com/index.php/serie/Card-Captor-Sakura", lien: "https://www.manga-news.com/index.php/manga/Card-Captor-Sakura-Edition-Deluxe/vol-1", vf: 9, vo: 9, voStatut: "Terminé", edition: true } };
  const info = C.infosParution(s, enr, Date.now(), 9);
  assert.equal(info.parus, 9); assert.equal(info.etat, "Terminée");
  assert.equal(C.statutSerie([1, 2, 3, 4, 5, 6, 7, 8, 9], info).cle, "finie");
});
t("export .xlsx (BD ado-adulte) : colonnes décalées, ISBN sur sa propre ligne", () => {
  const titre = (tome, album) => { const r = Array(22).fill(null); r[0] = "Agito Cosmos"; r[5] = `Tome : ${tome}`; r[8] = album; r[15] = "Milhaud Olivier"; r[21] = "Glénat"; return r; };
  const ex = (bib, cote, statut, code) => { const r = Array(23).fill(null); Object.assign(r, { 0: bib, 2: cote, 5: statut, 6: "Ado", 9: "CS1: BD", 12: "CS2: Science-fiction", 16: "CS3: Non renseigné", 18: "Nb prêts total : 13", 22: code }); return r; };
  const isbn = (v) => { const r = Array(12).fill(null); r[11] = v; return r; };
  const rows = [
    titre(1, "Aquaviva"), [], ex("Servon-sur-Vilaine", "BDJ AGI 1", "Emprunté", "30327000237694"), isbn("978-2-7234-8412-1"),
    ex("Noyal-sur-Vilaine", "BD AGI T1", "Disponible", "L-034993"), isbn("978-2-7234-8412-1"),
    titre(2, "Pro humanitate"), ex("Servon-sur-Vilaine", "BDJ AGI 2", "Disponible", "1114860"), [], isbn("978-2-7234-9044-3"),
  ];
  const l = C.lireExportOrphee(rows).exemplaires;
  assert.equal(l.length, 3);
  assert.deepEqual(l.map((x) => [x.bib, x.album, x.auteur, x.editeur, x.cote, x.statut, x.public]), [
    ["Servon-sur-Vilaine", "Aquaviva", "Milhaud Olivier", "Glénat", "BDJ AGI 1", "Emprunté", "Ado"],
    ["Noyal-sur-Vilaine", "Aquaviva", "Milhaud Olivier", "Glénat", "BD AGI T1", "Disponible", "Ado"],
    ["Servon-sur-Vilaine", "Pro humanitate", "Milhaud Olivier", "Glénat", "BDJ AGI 2", "Disponible", "Ado"],
  ]);
  assert.deepEqual(l.map((x) => x.isbn), ["9782723484121", "9782723484121", "9782723490443"]);
  assert.deepEqual(l.map((x) => x.codeBarre), ["30327000237694", "L-034993", "1114860"]);
  assert.deepEqual(l.map((x) => x.prets), [13, 13, 13]);
  assert.equal(l[0].genre, "Science-fiction");
});

console.log(`${ok} tests réussis${process.exitCode ? ", des échecs ci-dessus" : ""}.`);

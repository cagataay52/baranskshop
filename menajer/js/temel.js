/* Bonservis — temel tanımlar: ligler, uyruklar, isim havuzları, yardımcılar */
"use strict";
window.LIGLER = [];
function LIG(id, ad, ulke, nat, takimlar) {
  LIGLER.push({ id, ad, ulke, nat, takimlar });
}

const MEVKI = {
  GK: { k: "KL", ad: "Kaleci", g: "KL" },
  CB: { k: "STP", ad: "Stoper", g: "DF" },
  RB: { k: "SĞB", ad: "Sağ bek", g: "DF" },
  LB: { k: "SLB", ad: "Sol bek", g: "DF" },
  DM: { k: "DOS", ad: "Ön libero", g: "OS" },
  CM: { k: "OS", ad: "Merkez orta saha", g: "OS" },
  AM: { k: "OOS", ad: "On numara", g: "OS" },
  RW: { k: "SĞK", ad: "Sağ kanat", g: "FV" },
  LW: { k: "SLK", ad: "Sol kanat", g: "FV" },
  ST: { k: "SNT", ad: "Santrfor", g: "FV" },
};
const MEVKI_SIRA = ["GK", "CB", "RB", "LB", "DM", "CM", "AM", "RW", "LW", "ST"];

const ULKE = {
  TR: "Türkiye", EN: "İngiltere", SC: "İskoçya", WA: "Galler", NI: "Kuzey İrlanda", IE: "İrlanda", ES: "İspanya",
  PT: "Portekiz", FR: "Fransa", DE: "Almanya", IT: "İtalya", NL: "Hollanda", BE: "Belçika", CH: "İsviçre", AT: "Avusturya",
  DK: "Danimarka", SE: "İsveç", NO: "Norveç", FI: "Finlandiya", IS: "İzlanda", PL: "Polonya", CZ: "Çekya", SK: "Slovakya",
  HU: "Macaristan", HR: "Hırvatistan", RS: "Sırbistan", SI: "Slovenya", BA: "Bosna-Hersek", ME: "Karadağ", AL: "Arnavutluk",
  XK: "Kosova", MK: "Kuzey Makedonya", GR: "Yunanistan", RO: "Romanya", BG: "Bulgaristan", UA: "Ukrayna", RU: "Rusya",
  GE: "Gürcistan", AM: "Ermenistan", UZ: "Özbekistan", BR: "Brezilya", AR: "Arjantin", UY: "Uruguay", CO: "Kolombiya",
  CL: "Şili", PY: "Paraguay", EC: "Ekvador", VE: "Venezuela", PE: "Peru", MX: "Meksika", US: "ABD", CA: "Kanada",
  JM: "Jamaika", HN: "Honduras", PA: "Panama", DO: "Dominik C.", HT: "Haiti", NG: "Nijerya", GH: "Gana", CI: "Fildişi Sahili",
  SN: "Senegal", CM: "Kamerun", ML: "Mali", MA: "Fas", DZ: "Cezayir", TN: "Tunus", EG: "Mısır", BF: "Burkina Faso",
  GN: "Gine", CD: "Kongo DC", CG: "Kongo", GA: "Gabon", AO: "Angola", CV: "Yeşil Burun", GM: "Gambiya", ZM: "Zambiya",
  ZW: "Zimbabve", MZ: "Mozambik", TG: "Togo", BJ: "Benin", GW: "Gine-Bissau", ZA: "Güney Afrika", TD: "Çad", TZ: "Tanzanya",
  NE: "Nijer", GQ: "Ekvator Ginesi", CF: "Orta Afrika", BI: "Burundi", LY: "Libya", KR: "Güney Kore", JP: "Japonya",
  AU: "Avustralya", NZ: "Yeni Zelanda", ID: "Endonezya", JO: "Ürdün", SR: "Surinam", LU: "Lüksemburg", EE: "Estonya",
  LT: "Litvanya", GP: "Guadeloupe", GF: "Fransız Guyanası",
};

/* Kurgusal genç ve yedek oyuncular için isim havuzları */
const ISIM = {
  TR: ["Emre Mert Burak Kerem Arda Berk Can Efe Yusuf Ali Ahmet Mehmet Oğuz Umut Serkan Onur Barış Eren Kaan Doğukan Batuhan Furkan Enes Alperen Berat Hakan Tolga Selim Ozan Emir Yiğit Atakan Halil İbrahim Mustafa Taha Semih Yasin Ege Bora Görkem Tuna Çınar Rüzgar Poyraz Kuzey Metin Sinan",
       "Yılmaz Kaya Demir Şahin Çelik Yıldız Yıldırım Öztürk Aydın Özdemir Arslan Doğan Kılıç Aslan Çetin Kara Koç Kurt Özkan Şimşek Polat Erdem Güler Taş Aksoy Bulut Ünal Keskin Tekin Karaca Uysal Sarı Ateş Coşkun Bayram Akın Kahraman Bozkurt Toprak Duman Ekinci Sönmez Alkan Avcı Gündüz Türkmen Akgül Orhan Turan Uçar"],
  EN: ["Jack Harry Charlie Oliver George Alfie Noah Leo Archie Freddie Josh Ethan Kai Tyler Reece Jamie Callum Mason Lewis Ben Sam Joe Ryan Jordan Luke Rhys Jayden Tom Louie Ollie Toby Max",
       "Smith Jones Taylor Brown Wilson Evans Thomas Johnson Roberts Walker Wright Robinson Thompson White Hughes Edwards Green Hall Wood Harris Clarke Jackson Turner Hill Cooper Ward Morris Moore Watson Barnes Okafor Mensah Campbell Bennett Price Fletcher"],
  ES: ["Pablo Álvaro Hugo Diego Javier Sergio Marcos Adrián Iker Unai Pol Marc Jorge Rubén Raúl Dani Carlos Mario Gonzalo Aitor Asier Íñigo Nico Álex Víctor Izan Oier Ander",
       "García Martínez López Sánchez González Pérez Rodríguez Fernández Gómez Díaz Moreno Muñoz Romero Navarro Torres Ruiz Ramos Gil Serrano Molina Ortega Delgado Castro Iglesias Herrera Vidal Prieto Cano Soler Arrieta Etxeberria"],
  IT: ["Lorenzo Matteo Alessandro Francesco Andrea Riccardo Tommaso Davide Federico Gabriele Simone Marco Luca Nicolò Filippo Pietro Edoardo Giacomo Samuele Christian Daniele Michele",
       "Rossi Russo Ferrari Esposito Bianchi Romano Colombo Ricci Marino Greco Bruno Gallo Conti Esposti Mancini Costa Giordano Rizzo Lombardi Moretti Barbieri Fontana Santoro Mariani Rinaldi Caruso Ferri Galli Martini Leone"],
  DE: ["Lukas Leon Finn Jonas Paul Felix Luca Elias Noah Ben Tim Jan Niklas Moritz Julian Max Tom Nico Jannik Fabian Marvin Kevin Dennis Erik Malte Linus",
       "Müller Schmidt Schneider Fischer Weber Meyer Wagner Becker Schulz Hoffmann Koch Richter Klein Wolf Schröder Neumann Schwarz Zimmermann Braun Krüger Hartmann Lange Werner Krause Lehmann Köhler Brandt Vogel Arslan Yıldız"],
  FR: ["Lucas Hugo Théo Nathan Enzo Mathis Tom Louis Raphaël Jules Maxime Antoine Kylian Yanis Mehdi Moussa Ibrahima Mamadou Ousmane Bilal Rayan Noah Adam Kenzo Warren Ilyes",
       "Martin Bernard Dubois Thomas Robert Richard Petit Durand Leroy Moreau Simon Laurent Lefebvre Michel Garcia David Bertrand Roux Vincent Fournier Diallo Traoré Koné Camara Diop Ndiaye Bamba Sylla Cissé Konaté"],
  BR: ["Gabriel Lucas Matheus Pedro Rafael Vitor João Gustavo Felipe Igor Caio Thiago Bruno Rodrigo Kauã Wesley Luan Davi Endrick Vinícius",
       "Silva Santos Oliveira Souza Lima Pereira Costa Ferreira Alves Ribeiro Carvalho Gomes Martins Araújo Barbosa Rocha Nascimento Moura"],
  AF: ["Moussa Ibrahim Samuel Emmanuel Kwame Yaw Chidi Victor Abdoulaye Seydou Lamine Joseph Daniel Kelechi Ismaila Boubacar Ousmane Prince Aziz Cheikh",
       "Mensah Boateng Osei Okafor Adeyemi Diallo Traoré Keita Touré Coulibaly Sarr Ndiaye Owusu Ekong Nwankwo Asante Kamara Bah Fofana Sow"],
  AR: ["Santiago Mateo Thiago Valentín Joaquín Tomás Facundo Agustín Franco Nicolás Lautaro Gonzalo Ezequiel Julián Bruno",
       "González Rodríguez Fernández López Martínez Pérez Gómez Díaz Romero Sosa Álvarez Acosta Benítez Medina Herrera Ledesma Paredes"],
  PT: ["João Diogo Rodrigo Tiago Rafael Gonçalo Pedro Francisco Martim Tomás Bernardo Rúben Nuno André",
       "Silva Santos Ferreira Pereira Oliveira Costa Rodrigues Martins Sousa Fernandes Gonçalves Gomes Lopes Marques Almeida Ribeiro Pinto"],
  NL: ["Daan Sem Lucas Milan Levi Luuk Bram Jesse Thijs Stijn Ruben Jayden Tygo Noah",
       "de Jong Jansen de Vries van den Berg van Dijk Bakker Visser Smit Meijer de Boer Mulder Bos Vos Peters Hendriks"],
};
const AF_NAT = ["GH", "NG", "SN", "CI", "ML", "CM", "GN", "BF"];
const HAVUZ_ULKE = { TR: "TR", EN: "EN", ES: "ES", IT: "IT", DE: "DE", FR: "FR", BR: "BR", AR: "AR", PT: "PT", NL: "NL" };

/* Rakip menajerlik şirketleri (kurgusal) */
const RAKIPLER = [
  { ad: "Atlas Sports Group", rep: 88 }, { ad: "Meridian Football", rep: 84 }, { ad: "Iberia Talent", rep: 80 },
  { ad: "Rheinland Sportmanagement", rep: 74 }, { ad: "Ponte Agenzia Sportiva", rep: 72 }, { ad: "Crown Football Partners", rep: 78 },
  { ad: "Lagune Sports", rep: 66 }, { ad: "Orbit Management", rep: 62 }, { ad: "Anadolu Spor Yönetim", rep: 58 },
  { ad: "Boğaziçi Futbol Ajansı", rep: 52 }, { ad: "Sahel Athletes", rep: 55 }, { ad: "Nordlys Agency", rep: 50 },
];

/* Lig ekonomisi: transfer ve maaş çarpanları */
const LIG_PARA = { en: 1.0, es: 0.55, de: 0.5, it: 0.5, fr: 0.4, tr: 0.22 };
const LIG_MAAS = { en: 1.0, es: 0.8, de: 0.75, it: 0.72, fr: 0.65, tr: 0.62 };

/* Yardımcılar */
const R = Math.random;
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const rf = (a, b) => a + R() * (b - a);
const sec = (arr) => arr[Math.floor(R() * arr.length)];
const kis = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function hash(n) { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return x >>> 0; }
function gauss() { return (R() + R() + R() + R() - 2) / 1.15; }

function para(v) {
  const s = v < 0 ? "−" : "";
  v = Math.abs(v);
  if (v >= 1e6) return s + "€" + (v / 1e6).toLocaleString("tr-TR", { maximumFractionDigits: v >= 1e8 ? 0 : 1 }) + " mn";
  if (v >= 1e4) return s + "€" + Math.round(v / 1e3).toLocaleString("tr-TR") + " bin";
  return s + "€" + Math.round(v).toLocaleString("tr-TR");
}
const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const AYLAR_UZUN = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
function haftaTarih(sezon, hafta) {
  const d = new Date(sezon, 6, 1);
  d.setDate(d.getDate() + hafta * 7);
  return d;
}
function tarihYaz(d, uzun) { return d.getDate() + " " + (uzun ? AYLAR_UZUN : AYLAR)[d.getMonth()] + " " + d.getFullYear(); }

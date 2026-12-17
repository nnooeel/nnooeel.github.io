const sortie = document.querySelector("#sortie"); // zone des réponses
const formulaire = document.querySelector("#formulaire"); // formulaire du terminal
const champ = document.querySelector("#commande"); // champ de saisie
const terminal = document.querySelector("#terminal"); // écran complet du terminal
const chemin = document.querySelector("#chemin"); // dossier affiché devant la saisie
let code = 0; // code de retour : 0 = réussi
const demarrage = Date.now(); // heure d'ouverture de la page
const maison = "/home/visiteur"; // dossier de départ
let dossier = maison; // dossier où l'on se trouve
const historique = []; // commandes déjà tapées
let position = 0; // place dans l'historique
const dossiers = { // chaque dossier et son contenu
  "/": ["home/"], // racine
  "/home": ["visiteur/"], // dossier des utilisateurs
  "/home/visiteur": ["bienvenue.txt", "qui_je_suis.txt", "pourquoi.txt", "contact.sh", "projets/", "parcours/", ".indice"], // accueil
  "/home/visiteur/projets": ["raspberry.txt", "ctf.txt", "objets_rouges.txt", "jeux.txt"], // projets
  "/home/visiteur/parcours": ["ecole.log", "kudelski.log", "techspark.log", ".coffre/"], // parcours
  "/home/visiteur/parcours/.coffre": ["flag.b64"], // dossier secret
}; // fin des dossiers
const fichiers = { // texte de chaque fichier
  "/home/visiteur/bienvenue.txt": "Bienvenue ! Un secret est caché ici. Les fichiers cachés commencent par un point...", // mot d'accueil
  "/home/visiteur/qui_je_suis.txt": "Léon Llaneza, 16 ans, né à Lausanne. Passionné d'informatique et d'escalade.", // présentation
  "/home/visiteur/pourquoi.txt": "J'aime comprendre les protocoles, relier les machines et chercher la panne.", // motivation
  "/home/visiteur/contact.sh": "Email : leon.techspark@gmail.com\nGitHub : github.com/nnooeel", // contact
  "/home/visiteur/.indice": "Bien vu ! Va voir dans parcours/ avec : ls -a", // premier indice
  "/home/visiteur/projets/raspberry.txt": "Un Raspberry Pi sur mon réseau bloque les publicités.", // projet 1
  "/home/visiteur/projets/ctf.txt": "Défis de cybersécurité : picoCTF surtout, TryHackMe et d'autres.", // projet 2
  "/home/visiteur/projets/objets_rouges.txt": "Détection d'objets rouges avec les pixels, sans IA.", // projet 3
  "/home/visiteur/projets/jeux.txt": "Snake, Tetris, jeu de la vie et plein d'autres.", // projet 4
  "/home/visiteur/parcours/ecole.log": "Secondaire VP à Villamont, Lausanne.", // école
  "/home/visiteur/parcours/kudelski.log": "2025 : une semaine chez Kudelski Security, énormément de CTF.", // stage
  "/home/visiteur/parcours/techspark.log": "Une douzaine de stages pendant les vacances.", // stages
  "/home/visiteur/parcours/.coffre/flag.b64": "ZmxhZ3tiaWdfYnJvdGhlcl9sb2tpbmdfeW91fQ==", // message codé
}; // fin des fichiers
const manuel = { // chaque commande : syntaxe et rôle
  "ls": ["ls [-al] [dossier]", "liste les fichiers"], // liste
  "cd": ["cd [dossier]", "change de dossier"], // déplacement
  "pwd": ["pwd", "affiche le dossier actuel"], // position
  "find": ["find [-name motif]", "cherche des fichiers"], // recherche de fichiers
  "cat": ["cat fichier...", "affiche des fichiers"], // lecture
  "head": ["head [-n N] fichier", "premières lignes"], // début
  "tail": ["tail [-n N] fichier", "dernières lignes"], // fin
  "grep": ["grep [-i] motif fichier", "cherche un mot"], // recherche de texte
  "base64": ["base64 [-d] fichier", "code ou décode"], // codage
  "echo": ["echo [texte]", "affiche du texte"], // répétition
  "whoami": ["whoami", "nom d'utilisateur"], // utilisateur
  "uname": ["uname [-a|-r]", "infos système"], // système
  "date": ["date", "date et heure"], // date
  "ip": ["ip a | ip r", "réseau (fictif)"], // adresses
  "ping": ["ping [-c N] hôte", "teste une connexion (simulé)"], // ping
  "history": ["history", "commandes tapées"], // historique
  "man": ["man commande", "manuel d'une commande"], // manuel
  "clear": ["clear", "efface l'écran"], // effacement
  "exit": ["exit", "quitte la session"], // sortie
}; // fin du manuel
function erreur(message, numero = 1) { // signale une erreur
  code = numero; // retient le code d'erreur
  return message; // renvoie le message
} // fin
function contenu(nom, commande) { // lit un fichier ou signale pourquoi c'est impossible
  if (!nom) return { erreur: commande + ": opérande manquant" }; // aucun nom
  const route = resoudre(nom); // chemin complet
  if (existe(dossiers, route)) return { erreur: commande + ": " + nom + ": est un dossier" }; // c'est un dossier
  if (!existe(fichiers, route)) return { erreur: commande + ": " + nom + ": Aucun fichier ou dossier de ce type" }; // absent
  return { texte: fichiers[route] }; // contenu trouvé
} // fin
function lister(args) { // commande ls
  const options = args.filter((m) => m.startsWith("-")).join("").replaceAll("-", ""); // lettres des options
  if (/[^al1h]/.test(options)) return erreur("ls: option invalide -- '" + options + "'", 2); // option inconnue
  const cible = args.find((m) => !m.startsWith("-")) || "."; // dossier demandé
  const route = resoudre(cible); // chemin complet
  if (existe(fichiers, route)) return cible; // ls sur un fichier
  if (!existe(dossiers, route)) return erreur("ls: impossible d'accéder à '" + cible + "': Aucun fichier ou dossier de ce type", 2); // absent
  let noms = dossiers[route].filter((n) => options.includes("a") || !n.startsWith(".")); // cache les points
  if (options.includes("a")) noms = ["./", "../"].concat(noms); // ajoute . et ..
  if (!options.includes("l")) return noms.join("  "); // liste simple
  const lignes = noms.map(function (n) { // liste détaillée
    const estDossier = n.endsWith("/"); // dossier ou fichier ?
    const taille = estDossier ? 4096 : new TextEncoder().encode(fichiers[resoudre(route + "/" + n)]).length; // taille en octets
    const droits = estDossier ? "drwxr-xr-x" : n.endsWith(".sh") ? "-rwxr-xr-x" : "-rw-r--r--"; // permissions
    return droits + " leon leon " + String(taille).padStart(4) + " déc 16 " + n; // une ligne
  }); // fin de la liste
  return "total " + noms.length + "\n" + lignes.join("\n"); // résultat complet
} // fin
function chercher(route) { // liste tous les chemins sous un dossier
  return dossiers[route].flatMap(function (nom) { // chaque élément
    const complet = resoudre(route + "/" + nom); // chemin complet
    return nom.endsWith("/") ? [complet].concat(chercher(complet)) : [complet]; // explore les dossiers
  }); // fin de la boucle
} // fin
function texteRecu(nom, args, entree) { // texte venant d'un fichier ou d'un tube |
  if (args.length === 0 && entree !== null) return { texte: entree }; // vient du tube
  return contenu(args[0], nom); // vient d'un fichier
} // fin
function changer(nom) { // commande cd
  const route = resoudre(nom || "~"); // sans nom, retour à la maison
  if (existe(fichiers, route)) return "bash: cd: " + nom + ": N'est pas un dossier"; // erreur fichier
  if (!existe(dossiers, route)) return "bash: cd: " + nom + ": Aucun fichier ou dossier de ce type"; // erreur absent
  dossier = route; // change de dossier
  chemin.textContent = raccourci(dossier); // met à jour l'invite
  return ""; // cd n'affiche rien
} // fin
function lancer(mots, entree) { // exécute une commande simple
  const [nom, ...args] = mots; // commande et arguments
  const ligne = mots.join(" "); // ligne complète
  if (nom === "help") return "bash simulé. Syntaxe des commandes :\n\n" + Object.values(manuel).map((m) => "  " + m[0]).join("\n") + "\n\nTape « man commande » pour les détails.\nTubes : cat fichier | grep mot\nTab : compléter · ↑ ↓ : historique\nCtrl+L : effacer · Ctrl+C : annuler"; // aide
  if (nom === "man") { // manuel
    if (!args[0]) return erreur("Quelle page de manuel voulez-vous ?"); // rien demandé
    if (!existe(manuel, args[0])) return erreur("Aucune entrée de manuel pour " + args[0], 16); // inconnue
    return "NOM\n    " + args[0] + " - " + manuel[args[0]][1] + "\n\nSYNOPSIS\n    " + manuel[args[0]][0]; // page
  } // fin du manuel
  if (nom === "ls") return lister(args); // liste
  if (nom === "ll") return lister(["-la"].concat(args)); // alias de ls -la
  if (nom === "cd") { const reponse = changer(args[0]); return reponse ? erreur(reponse) : ""; } // déplacement
  if (nom === "pwd") return dossier; // position
  if (nom === "find") { // recherche
    const i = args.indexOf("-name"); // option -name
    const motif = i >= 0 ? (args[i + 1] || "").replaceAll("*", "") : ""; // mot cherché
    return chercher(dossier).filter((r) => r.split("/").pop().includes(motif)).map((r) => "." + r.slice(dossier.length)).join("\n"); // résultats
  } // fin de find
  if (nom === "cat") { // lecture
    if (args.length === 0 && entree !== null) return entree; // lit le tube
    if (args.length === 0) return erreur("cat: opérande manquant"); // rien à lire
    return args.map(function (fichier) { // chaque fichier
      const lu = contenu(fichier, "cat"); // lecture
      return lu.erreur ? erreur(lu.erreur) : lu.texte; // texte ou erreur
    }).join("\n"); // à la suite
  } // fin de cat
  if (nom === "head" || nom === "tail") { // début ou fin
    const i = args.indexOf("-n"); // option -n
    const combien = i >= 0 ? Math.max(0, parseInt(args[i + 1], 10) || 0) : 10; // nombre de lignes
    const reste = i >= 0 ? args.filter((_, k) => k !== i && k !== i + 1) : args; // le fichier
    const lu = texteRecu(nom, reste, entree); // texte à couper
    if (lu.erreur) return erreur(lu.erreur); // erreur
    const lignes = lu.texte.split("\n"); // découpe en lignes
    return (nom === "head" ? lignes.slice(0, combien) : lignes.slice(Math.max(0, lignes.length - combien))).join("\n"); // garde la partie
  } // fin de head et tail
  if (nom === "grep") { // recherche de texte
    const sansCasse = args.includes("-i"); // ignore les majuscules ?
    const reste = args.filter((a) => a !== "-i"); // motif et fichier
    const motif = reste.shift(); // le mot cherché
    if (motif === undefined) return erreur("usage: grep [-i] motif fichier", 2); // mauvaise syntaxe
    const lu = texteRecu(nom, reste, entree); // texte à fouiller
    if (lu.erreur) return erreur(lu.erreur, 2); // erreur
    const normal = (t) => (sansCasse ? t.toLowerCase() : t); // met en minuscules si demandé
    const trouve = lu.texte.split("\n").filter((l) => normal(l).includes(normal(motif))); // lignes qui contiennent
    if (trouve.length === 0) code = 1; // rien trouvé
    return trouve.join("\n"); // résultat
  } // fin de grep
  if (nom === "base64") { // codage
    const decode = args.includes("-d"); // décoder ?
    const lu = texteRecu(nom, args.filter((a) => a !== "-d"), entree); // texte source
    if (lu.erreur) return erreur(lu.erreur); // erreur
    try { // essaie
      if (decode) return new TextDecoder().decode(Uint8Array.from(atob(lu.texte), (c) => c.charCodeAt(0))); // décode
      return btoa(String.fromCharCode(...new TextEncoder().encode(lu.texte))); // code
    } catch (e) { // texte non codé
      return erreur("base64: entrée incorrecte"); // message
    } // fin de l'essai
  } // fin de base64
  if (nom === "echo") return args.join(" "); // répète
  if (nom === "whoami") return "visiteur"; // utilisateur
  if (nom === "uname") return args[0] === "-a" ? "Linux portfolio 6.1.0-sim armv7l GNU/Linux" : args[0] === "-r" ? "6.1.0-sim" : "Linux"; // système simulé
  if (nom === "date") return new Date().toLocaleString("fr-CH", { dateStyle: "full", timeStyle: "medium" }); // date
  if (nom === "ip") { // réseau fictif
    if (["a", "addr"].includes(args[0])) return "1: lo: <LOOPBACK,UP>\n    inet 127.0.0.1/8\n2: eth0: <BROADCAST,UP>\n    inet 192.168.1.42/24"; // adresses
    if (["r", "route"].includes(args[0])) return "default via 192.168.1.1 dev eth0\n192.168.1.0/24 dev eth0 src 192.168.1.42"; // routes
    return erreur("Usage: ip a | ip r", 255); // syntaxe
  } // fin de ip
  if (nom === "ping") { // faux ping
    const i = args.indexOf("-c"); // option -c
    const fois = i >= 0 ? Math.min(Math.max(parseInt(args[i + 1], 10) || 4, 1), 10) : 4; // entre 1 et 10
    const hote = args.filter((_, k) => i < 0 || (k !== i && k !== i + 1))[0]; // machine visée
    if (!hote) return erreur("ping: utilisation : adresse de destination requise", 2); // rien
    const reponses = Array.from({ length: fois }, (_, k) => "64 octets de " + hote + " : icmp_seq=" + (k + 1) + " ttl=64 temps=" + (1 + k % 3) + " ms"); // réponses
    return "PING " + hote + " (simulation)\n" + reponses.join("\n") + "\n--- " + hote + " ---\n" + fois + " transmis, " + fois + " reçus, 0 % de perte"; // bilan
  } // fin de ping
  if (nom === "history") return historique.map((c, i) => String(i + 1).padStart(5) + "  " + c).join("\n"); // historique
  if (nom === "exit") return "logout"; // fausse sortie
  if (nom === "sl") { lancerTrain(); return ""; } // train
  if (nom === "./contact.sh" || ((nom === "bash" || nom === "sh") && args[0])) { // lance le script
    const lu = contenu(nom.startsWith("./") ? nom : args[0], "bash"); // cherche le script
    return lu.erreur ? erreur(lu.erreur, 127) : resoudre(nom.startsWith("./") ? nom : args[0]).endsWith(".sh") ? lu.texte : erreur("bash: ce n'est pas un script", 126); // résultat
  } // fin du script
  if (nom === "sudo") return erreur("visiteur n'apparaît pas dans le fichier sudoers."); // pas administrateur
  if (["rm", "rmdir", "mkdir", "touch", "mv", "cp", "chmod", "chown"].includes(nom)) return erreur(nom + ": Système de fichiers accessible en lecture seulement"); // lecture seule
  return erreur("bash: " + nom + " : commande introuvable", 127); // inconnue
} // fin
function repondre(ligne) { // gère les tubes et les guillemets
  const precedent = code; // code de la commande d'avant
  code = 0; // on repart de zéro
  let resultat = null; // texte passé d'une commande à l'autre
  const etapes = ligne.match(/(?:"[^"]*"|'[^']*'|[^|])+/g) || []; // découpe aux |
  for (const etape of etapes) { // chaque commande du tube
    const mots = (etape.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((m) => m.replace(/^(["'])(.*)\1$/, "$2").replace("$?", precedent)); // découpe et enlève les guillemets
    if (mots.length === 0) return erreur("bash: erreur de syntaxe près de « | »", 2); // tube vide
    resultat = lancer(mots, resultat); // exécute
    if (code !== 0) break; // une erreur arrête le tube
  } // fin de la boucle
  return resultat || ""; // résultat final
} // fin
function executer(texte) { // exécute une ligne tapée
  let ligne = texte.trim(); // enlève les espaces
  if (ligne === "!!") ligne = historique[historique.length - 1] || "!!"; // répète la dernière commande
  invite(texte.trim()); // recopie la ligne tapée
  if (ligne !== "") historique.push(ligne); // mémorise
  position = historique.length; // se place à la fin
  if (ligne === "clear") sortie.textContent = ""; // efface
  else if (ligne !== "") { // sinon
    const reponse = repondre(ligne); // cherche la réponse
    if (reponse !== "") ecrire(reponse + "\n"); // l'affiche
  } // fin
  terminal.scrollTop = terminal.scrollHeight; // descend en bas
} // fin
function invite(ligne) { // écrit l'invite suivie d'un texte
  ecrire("visiteur@portfolio", "user"); // nom en vert
  ecrire(":"); // séparateur
  ecrire(raccourci(dossier), "chemin"); // dossier en bleu
  ecrire("$ " + ligne + "\n"); // texte
} // fin
const train = document.querySelector("#train"); // le train de la page
train.textContent = [ // dessin du train, ligne par ligne
  "      o O o                      ", // fumée
  "     o      ______    ______     ", // toits des wagons
  "   _||__   | [] []|  | [] []|    ", // cheminée et fenêtres
  "  |  [] |__|______|__|______|    ", // cabine et wagons
  " /_o__o_|   o    o    o    o     ", // roues
].join("\n"); // met chaque ligne sous la précédente
let minuterie; // retient quand cacher le train
function lancerTrain() { // fait passer le train
  clearTimeout(minuterie); // annule l'ancienne attente
  train.classList.remove("roule"); // arrête l'ancien trajet
  train.hidden = false; // montre le train
  void train.offsetWidth; // force le navigateur à repartir de zéro
  train.classList.add("roule"); // démarre le trajet
  minuterie = setTimeout(function () { // attend la fin du trajet
    train.hidden = true; // cache le train
  }, 6000); // 6000 millisecondes = 6 secondes
} // fin de la fonction
function ecrire(texte, classe) { // ajoute du texte à l'écran
  const morceau = document.createElement("span"); // crée un élément
  if (classe) morceau.className = classe; // lui donne une couleur
  morceau.textContent = texte; // texte sans interpréter de HTML
  sortie.append(morceau); // l'ajoute à l'écran
} // fin
function raccourci(route) { // remplace le dossier de départ par ~
  return route.replace(maison, "~"); // version courte
} // fin
function resoudre(cible) { // transforme un nom en chemin complet
  const depart = cible.startsWith("/") ? "" : cible.startsWith("~") ? maison : dossier; // point de départ
  const parties = []; // morceaux du chemin
  (depart + "/" + cible.replace(/^~/, "")).split("/").forEach(function (partie) { // découpe aux /
    if (partie === "..") parties.pop(); // remonte d'un dossier
    else if (partie !== "" && partie !== ".") parties.push(partie); // avance d'un dossier
  }); // fin de la boucle
  return "/" + parties.join("/"); // recolle le chemin
} // fin
function existe(liste, cle) { // vérifie qu'une entrée existe vraiment
  return Object.hasOwn(liste, cle); // vrai ou faux
} // fin
function completer() { // complète avec la touche Tab
  const mots = champ.value.split(" "); // découpe la saisie
  const debut = mots.pop(); // dernier mot commencé
  const coupe = debut.lastIndexOf("/") + 1; // sépare le dossier du nom
  const base = debut.slice(0, coupe); // partie dossier
  const route = resoudre(base || "."); // chemin à explorer
  const choix = mots.length === 0 ? ["help"].concat(Object.keys(manuel)) : existe(dossiers, route) ? dossiers[route] : []; // possibilités
  const trouves = choix.filter((nom) => nom.startsWith(debut.slice(coupe))); // celles qui correspondent
  if (trouves.length === 1) champ.value = mots.concat(base + trouves[0]).join(" "); // complète
  else if (trouves.length > 1) ecrire(trouves.join("  ") + "\n"); // montre les choix
} // fin
champ.addEventListener("keydown", function (evenement) { // quand on appuie sur une touche
  if (evenement.ctrlKey && evenement.key === "l") { // Ctrl+L
    evenement.preventDefault(); // bloque l'action du navigateur
    sortie.textContent = ""; // efface l'écran
  } // fin de Ctrl+L
  if (evenement.ctrlKey && evenement.key === "c" && champ.selectionStart === champ.selectionEnd) { // Ctrl+C sans sélection
    invite(champ.value + "^C"); // montre l'annulation
    champ.value = ""; // vide la saisie
    terminal.scrollTop = terminal.scrollHeight; // descend en bas
  } // fin de Ctrl+C
  if (evenement.key === "Tab" && champ.value !== "" && !evenement.shiftKey) { // Tab avec du texte
    evenement.preventDefault(); // reste dans le champ
    completer(); // complète
  } // fin du Tab
  if (evenement.key === "ArrowUp" || evenement.key === "ArrowDown") { // flèches haut et bas
    evenement.preventDefault(); // garde le curseur en place
    position += evenement.key === "ArrowUp" ? -1 : 1; // recule ou avance
    position = Math.max(0, Math.min(position, historique.length)); // reste dans les limites
    champ.value = historique[position] || ""; // affiche la commande
  } // fin des flèches
}); // fin de l'écoute
formulaire.addEventListener("submit", function (evenement) { // quand on valide
  evenement.preventDefault(); // empêche de recharger la page
  executer(champ.value); // lance la commande
  champ.value = ""; // vide le champ
}); // fin de l'écoute
terminal.addEventListener("click", function () { // clic n'importe où dans le terminal
  if (window.getSelection().toString() === "") champ.focus(); // écrit, sauf si on sélectionne du texte
}); // fin du clic

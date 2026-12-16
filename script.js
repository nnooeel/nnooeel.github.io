const sortie = document.querySelector("#sortie"); // zone des réponses
const formulaire = document.querySelector("#formulaire"); // formulaire du terminal
const champ = document.querySelector("#commande"); // champ de saisie
const terminal = document.querySelector("#terminal"); // écran complet du terminal
const chemin = document.querySelector("#chemin"); // dossier affiché devant la saisie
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
  "/home/visiteur/contact.sh": "Email : leonllaneza@icloud.com\nGitHub : github.com/nnooeel", // contact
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
const secrets = { // réponses fixes et clins d'œil
  "whoami": "visiteur (pour me connaître : cat qui_je_suis.txt)", // qui est connecté
  "hostname": "portfolio", // nom de la machine
  "uname": "Linux", // système simulé
  "uname -a": "Linux portfolio (simulation dans ton navigateur)", // détails du système
  "id": "uid=1000(visiteur) gid=1000(visiteur) groupes=1000(visiteur)", // identité
  "ip a": "lo: 127.0.0.1/8\neth0: 192.168.1.42/24 (adresse fictive)", // réseau inventé pour le jeu
  "ping leon": "4 paquets envoyés, 4 reçus, 0 % de perte. Léon est motivé !", // clin d'œil réseau
  "sudo su": "visiteur n'apparaît pas dans le fichier sudoers. Cet incident sera signalé. (Non, c'est pour rire.)", // faux administrateur
  "rm -rf /": "rm: Bien essayé ! Ce portfolio tient à la vie.", // fausse destruction
  "vim": "Tu es entré dans vim... Heureusement, je t'ai déjà fait sortir.", // blague sur vim
  "make coffee": "make: *** Aucune règle pour fabriquer « coffee ». Erreur 418 : je suis une théière.", // blague café
  "climb": "Prise à gauche, pied à droite... Tu es en haut ! (Ma passion : l'escalade.)", // clin d'œil escalade
  "hack": "Accès refusé. Ici, on teste seulement avec une autorisation.", // message éthique
  "exit": "logout... En vrai, reste encore un peu : tape contact.", // fausse sortie
}; // fin des clins d'œil
const aide = [ // texte de la commande help
  "Fichiers  : ls [-a] [-l], cd, pwd, cat, tree", // ligne fichiers
  "Système   : whoami, id, hostname, uname, date, history, echo, man, clear", // ligne système
  "Réseau    : ip a, ping leon", // ligne réseau
  "Décodage  : base64 -d fichier", // ligne décodage
  "Astuces   : Tab complète, flèches = historique. Il y a des surprises...", // ligne astuces
].join("\n"); // une ligne par catégorie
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
function lister(arguments_) { // commande ls
  const options = arguments_.filter((mot) => mot.startsWith("-")).join(""); // options comme -a
  const cible = arguments_.find((mot) => !mot.startsWith("-")) || "."; // dossier demandé
  const route = resoudre(cible); // chemin complet
  if (existe(fichiers, route)) return cible; // ls sur un fichier
  if (!existe(dossiers, route)) return "ls: impossible d'accéder à '" + cible + "': Aucun fichier ou dossier de ce type"; // erreur
  const noms = dossiers[route].filter((nom) => options.includes("a") || !nom.startsWith(".")); // cache les points
  if (!options.includes("l")) return noms.join("  "); // liste simple
  return noms.map((nom) => (nom.endsWith("/") ? "drwxr-xr-x  " : "-rw-r--r--  ") + "leon  " + nom).join("\n"); // liste détaillée
} // fin
function lire(nom, commande) { // lit un fichier
  if (!nom) return commande + ": il manque le nom du fichier"; // rien n'est donné
  const route = resoudre(nom); // chemin complet
  if (existe(dossiers, route)) return commande + ": " + nom + ": est un dossier"; // erreur dossier
  if (!existe(fichiers, route)) return commande + ": " + nom + ": Aucun fichier ou dossier de ce type"; // erreur absent
  return fichiers[route]; // contenu du fichier
} // fin
function changer(nom) { // commande cd
  const route = resoudre(nom || "~"); // sans nom, retour à la maison
  if (existe(fichiers, route)) return "bash: cd: " + nom + ": N'est pas un dossier"; // erreur fichier
  if (!existe(dossiers, route)) return "bash: cd: " + nom + ": Aucun fichier ou dossier de ce type"; // erreur absent
  dossier = route; // change de dossier
  chemin.textContent = raccourci(dossier); // met à jour l'invite
  return ""; // cd n'affiche rien
} // fin
function arbre(route, marge) { // commande tree
  return dossiers[route].filter((nom) => !nom.startsWith(".")).map(function (nom) { // chaque élément visible
    const ligne = marge + "|-- " + nom; // dessine la branche
    if (!nom.endsWith("/")) return ligne; // un fichier s'arrête ici
    return ligne + "\n" + arbre(resoudre(route + "/" + nom), marge + "    "); // un dossier est exploré
  }).join("\n"); // une ligne par élément
} // fin
function decoder(arguments_) { // commande base64 -d
  if (arguments_[0] !== "-d") return "usage: base64 -d fichier"; // mauvaise utilisation
  const contenu = lire(arguments_[1], "base64"); // lit le fichier
  if (!existe(fichiers, resoudre(arguments_[1] || "."))) return contenu; // renvoie l'erreur
  try { // essaie de décoder
    return atob(contenu); // décode le base64
  } catch (erreur) { // si le texte n'est pas codé
    return "base64: entrée incorrecte"; // message d'erreur
  } // fin de l'essai
} // fin
function repondre(ligne) { // trouve la réponse à une commande
  const [nom, ...arguments_] = ligne.split(/\s+/); // sépare la commande du reste
  if (existe(secrets, ligne)) return secrets[ligne]; // clin d'œil
  if (nom === "help") return aide; // aide
  if (nom === "ls") return lister(arguments_); // liste
  if (nom === "cd") return changer(arguments_[0]); // changement de dossier
  if (nom === "pwd") return dossier; // dossier actuel
  if (nom === "cat") return lire(arguments_[0], "cat"); // lecture
  if (nom === "tree") return ".\n" + arbre(dossier, ""); // arborescence
  if (nom === "base64") return decoder(arguments_); // décodage
  if (nom === "echo") return arguments_.join(" "); // répète le texte
  if (nom === "date") return new Date().toLocaleString("fr-CH"); // date et heure
  if (nom === "history") return historique.map((c, i) => (i + 1) + "  " + c).join("\n"); // historique
  if (nom === "man") return arguments_[0] ? "Pas de manuel ici, essaie help." : "Quelle page de manuel voulez-vous ?"; // manuel
  if (nom === "sudo") return "visiteur n'a pas les droits sudo sur cette machine."; // pas administrateur
  if (["rm", "mkdir", "touch", "mv", "cp", "chmod"].includes(nom)) return nom + ": Permission non accordée (système en lecture seule)"; // lecture seule
  if (nom === "./contact.sh" && dossier === maison) return lire("contact.sh", "bash"); // lance le faux script
  if (nom === "sl") { lancerTrain(); return "Tchou tchou !"; } // train
  return "bash: " + nom + ": commande introuvable"; // erreur comme un vrai terminal
} // fin
function executer(texte) { // exécute une commande
  const ligne = texte.trim(); // enlève les espaces autour
  ecrire("visiteur@portfolio", "user"); // nom en vert
  ecrire(":"); // séparateur
  ecrire(raccourci(dossier), "chemin"); // dossier en bleu
  ecrire("$ " + ligne + "\n"); // commande tapée
  if (ligne !== "") historique.push(ligne); // garde en mémoire
  position = historique.length; // se place à la fin
  if (ligne === "clear") sortie.textContent = ""; // efface l'écran
  else if (ligne !== "") { // si une commande est écrite
    const reponse = repondre(ligne); // cherche la réponse
    if (reponse !== "") ecrire(reponse + "\n"); // l'affiche
  } // fin de la condition
  terminal.scrollTop = terminal.scrollHeight; // descend en bas
} // fin
function completer() { // complète avec la touche Tab
  const mots = champ.value.split(" "); // découpe la saisie
  const debut = mots.pop(); // dernier mot commencé
  const coupe = debut.lastIndexOf("/") + 1; // sépare le dossier du nom
  const base = debut.slice(0, coupe); // partie dossier
  const route = resoudre(base || "."); // chemin à explorer
  const choix = mots.length === 0 ? ["help", "ls", "cd", "cat", "pwd", "tree", "clear", "whoami", "history", "base64"] : existe(dossiers, route) ? dossiers[route] : []; // possibilités
  const trouves = choix.filter((nom) => nom.startsWith(debut.slice(coupe))); // celles qui correspondent
  if (trouves.length === 1) champ.value = mots.concat(base + trouves[0]).join(" "); // complète
  else if (trouves.length > 1) ecrire(trouves.join("  ") + "\n"); // montre les choix
} // fin
champ.addEventListener("keydown", function (evenement) { // quand on appuie sur une touche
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

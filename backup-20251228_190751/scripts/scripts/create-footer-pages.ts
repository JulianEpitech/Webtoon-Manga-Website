import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const pages = [
  {
    slug: 'dmca',
    title: 'DMCA',
    order: 0,
    content: `
<p>rimuscans.com s'engage a respecter les droits de propriete intellectuelle des autres et nous attendons egalement de nos utilisateurs qu'ils fassent de meme. Conformement a la Digital Millennium Copyright Act (DMCA) des Etats-Unis, nous avons mis en place une politique de protection des droits d'auteur pour prevenir et remedier a toute violation presumee de droits d'auteur sur notre site.</p>

<h2>Procedure de reclamation de violation des droits d'auteur</h2>

<p>Si vous etes titulaire des droits d'auteur d'un contenu qui est utilise sans votre autorisation sur rimuscans.com, veuillez suivre la procedure decrite ci-dessous pour soumettre une reclamation de violation de droits d'auteur. Nous traiterons votre demande dans les plus brefs delais.</p>

<h3>1. Identification du materiel protege par le droit d'auteur</h3>
<p>Veuillez fournir une description detaillee du materiel protege par le droit d'auteur que vous estimez avoir ete viole, y compris son emplacement precis sur notre site. Incluez des liens, le cas echeant, pour nous aider a localiser rapidement le contenu incrimine.</p>

<h3>2. Preuve de droits d'auteur</h3>
<p>Veuillez fournir des preuves de votre droit de propriete sur le materiel protege par le droit d'auteur. Cela peut inclure des enregistrements de copyright, des licences ou tout autre document qui etablit votre statut de titulaire des droits d'auteur.</p>

<h3>3. Coordonnees de contact</h3>
<p>Fournissez vos coordonnees completes, y compris votre nom, votre adresse, votre numero de telephone et votre adresse e-mail, afin que nous puissions vous contacter pour obtenir des informations supplementaires, si necessaire.</p>

<h3>4. Declaration de bonne foi</h3>
<p>Vous devez inclure une declaration indiquant que vous croyez de bonne foi que l'utilisation du materiel protege par le droit d'auteur n'est pas autorisee par le titulaire des droits, son agent ou la loi.</p>

<h3>5. Declaration sous peine de parjure</h3>
<p>Fournissez une declaration sous peine de parjure affirmant que les informations fournies dans votre reclamation sont exactes et que vous etes le titulaire des droits d'auteur ou agissez au nom du titulaire des droits.</p>

<h3>6. Signature electronique</h3>
<p>Incluez une signature electronique ou une signature numerisee avec votre reclamation.</p>

<p>Nous examinerons attentivement votre reclamation et prendrons les mesures appropriees conformement a la DMCA. Cela peut inclure la suppression ou la desactivation de l'acces au contenu pretendument en infraction, ainsi que la resiliation du compte des utilisateurs impliques dans la violation repetee des droits d'auteur.</p>

<p>Veuillez noter que toute reclamation de violation des droits d'auteur doit etre soumise par le titulaire des droits d'auteur ou son representant autorise. Les reclamations soumises par des tiers non autorises ne seront pas prises en compte.</p>

<p>Nous vous remercions de votre comprehension et de votre cooperation dans le respect des droits de propriete intellectuelle. Si vous avez des questions supplementaires concernant notre politique de DMCA, veuillez nous contacter.</p>

<p><em>Veuillez noter que cette politique de DMCA est sujette a modification sans preavis et que toute modification sera publiee sur cette page.</em></p>

<p>Merci d'utiliser rimuscans.com de maniere responsable et legale.</p>

<p>Cordialement,<br><strong>L'equipe de rimuscans.com</strong></p>
    `.trim(),
  },
  {
    slug: 'conditions-utilisation',
    title: "Conditions d'utilisation",
    order: 1,
    content: `
<h2>1. Conditions</h2>
<p>En accedant a ce site Web, accessible depuis https://rimuscans.com/, vous acceptez d'etre lie par les presentes conditions generales d'utilisation du site Web et convenez que vous etes responsable de l'accord avec toutes les lois locales applicables. Si vous n'etes pas d'accord avec l'une de ces conditions, il vous est interdit d'acceder a ce site. Les documents contenus dans ce site Web sont proteges par le droit d'auteur et le droit des marques.</p>

<h2>2. Licence d'utilisation</h2>
<p>L'autorisation est accordee de telecharger temporairement une copie des documents sur le site Web de Rimuscans pour une visualisation transitoire personnelle et non commerciale uniquement. Ceci est l'octroi d'une licence, et non un transfert de titre, et sous cette licence, vous ne pouvez pas :</p>
<ul>
  <li>Modifier ou copier les documents</li>
  <li>Utiliser les documents a des fins commerciales ou pour toute presentation publique</li>
  <li>Tenter de decompiler tout logiciel contenu sur le site Web de Rimuscans</li>
  <li>Supprimer toute mention de droit d'auteur ou autre mention de propriete des documents</li>
  <li>Transferer les documents a une autre personne ou les mettre en miroir sur un autre serveur</li>
</ul>
<p>Cela permettra a rimuscans.com de resilier en cas de violation de l'une de ces restrictions. En cas de resiliation, votre droit de visualisation sera egalement resilie et vous devrez detruire tous les documents telecharges en votre possession que ce soit au format imprime ou electronique.</p>

<h2>3. Clause de non-responsabilite</h2>
<p>Tous les documents sur le site Web de rimuscans.com sont fournis "tels quels". rimuscans.com n'offre aucune garantie, qu'elle soit expresse ou implicite, et nie donc toutes les autres garanties. De plus, rimuscans.com ne fait aucune declaration concernant l'exactitude ou la fiabilite de l'utilisation des documents sur son site Web ou autrement lies a ces documents ou a tout site lie a ce site Web.</p>

<h2>4. Limitations</h2>
<p>rimuscans.com ou ses fournisseurs ne seront pas tenus responsables des dommages qui surviendraient avec l'utilisation ou l'impossibilite d'utiliser les documents sur le site Web de rimuscans.com, meme si rimuscans.com ou un representant autorise de ce site Web a ete informe, oralement ou par ecrit, de la possibilite de tels dommages. Certaines juridictions n'autorisent pas les limitations des garanties implicites ou les limitations de responsabilite pour les dommages accessoires, ces limitations peuvent ne pas s'appliquer a vous.</p>

<h2>5. Revisions et errata</h2>
<p>Les documents apparaissant sur le site Web de rimuscans.com peuvent contenir des erreurs techniques, typographiques ou photographiques. rimuscans.com ne promet pas que les documents de ce site Web sont exacts, complets ou a jour. rimuscans.com peut modifier les documents contenus sur son site Web a tout moment et sans preavis. rimuscans.com ne s'engage aucunement a mettre a jour les documents.</p>

<h2>6. Liens</h2>
<p>rimuscans.com n'a pas examine tous les sites lies a son site Web et n'est pas responsable du contenu de ces sites lies. La presence d'un lien n'implique pas l'approbation par rimuscans.com du site. L'utilisation de tout site Web lie est aux risques et perils de l'utilisateur.</p>

<h2>7. Modifications des conditions d'utilisation du site</h2>
<p>rimuscans.com peut reviser ces conditions d'utilisation pour son site Web a tout moment et sans preavis. En utilisant ce site Web, vous acceptez d'etre lie par la version actuelle de ces conditions generales d'utilisation.</p>

<h2>8. Votre vie privee</h2>
<p>Veuillez lire notre <a href="/info/politique-confidentialite">politique de confidentialite</a>.</p>

<h2>9. Droit applicable</h2>
<p>Toute reclamation relative au site Web de rimuscans.com sera regie par les lois applicables sans egard a ses dispositions relatives aux conflits de lois.</p>
    `.trim(),
  },
  {
    slug: 'politique-confidentialite',
    title: 'Politique de confidentialite',
    order: 2,
    content: `
<h2>1. Introduction</h2>
<p>Bienvenue sur Rimuscans (ci-apres "le Site", "nous", "notre"). Nous nous engageons a proteger la vie privee de nos utilisateurs ("vous", "votre"). Cette Politique de Confidentialite explique comment nous collectons, utilisons, divulguons et protegeons vos informations lorsque vous visitez notre site Web https://rimuscans.com/, y compris tout autre formulaire mediatique, canal mediatique, site Web mobile ou application mobile lie ou connecte a celui-ci (collectivement, le "Site"). Veuillez lire attentivement cette politique de confidentialite. Si vous n'etes pas d'accord avec les termes de cette politique de confidentialite, veuillez ne pas acceder au site.</p>
<p>Nous nous reservons le droit d'apporter des modifications a cette Politique de Confidentialite a tout moment et pour quelque raison que ce soit. Nous vous alerterons de tout changement en mettant a jour la date de "Derniere mise a jour" de cette Politique de Confidentialite.</p>

<h2>2. Collecte de vos informations</h2>
<p>Nous pouvons collecter des informations vous concernant de differentes manieres. Les informations que nous pouvons collecter sur le Site comprennent :</p>

<h3>Donnees personnelles</h3>
<p>Informations personnellement identifiables, telles que votre nom d'utilisateur, votre adresse e-mail, que vous nous fournissez volontairement lorsque vous vous inscrivez sur le Site ou lorsque vous choisissez de participer a diverses activites liees au Site, telles que les commentaires, les forums. Vous n'etes nullement oblige de nous fournir des informations personnelles de quelque nature que ce soit, cependant votre refus de le faire peut vous empecher d'utiliser certaines fonctionnalites du Site.</p>

<h3>Donnees derivees</h3>
<p>Informations que nos serveurs collectent automatiquement lorsque vous accedez au Site, telles que votre adresse IP, votre type de navigateur, votre systeme d'exploitation, vos heures d'acces et les pages que vous avez consultees directement avant et apres avoir accede au Site.</p>

<h3>Donnees de l'appareil mobile</h3>
<p>Informations sur l'appareil, telles que l'identifiant de votre appareil mobile, son modele et son fabricant, ainsi que les informations de localisation de votre appareil, si vous accedez au Site a partir d'un appareil mobile.</p>

<h2>3. Utilisation de vos informations</h2>
<p>Avoir des informations precises a votre sujet nous permet de vous offrir une experience fluide, efficace et personnalisee. Plus precisement, nous pouvons utiliser les informations collectees a votre sujet via le Site pour :</p>
<ul>
  <li>Creer et gerer votre compte</li>
  <li>Vous envoyer un e-mail concernant votre compte</li>
  <li>Permettre la communication entre utilisateurs</li>
  <li>Augmenter l'efficacite et le fonctionnement du Site</li>
  <li>Surveiller et analyser l'utilisation et les tendances pour ameliorer votre experience avec le Site</li>
  <li>Vous informer des mises a jour du Site</li>
  <li>Prevenir les activites frauduleuses et proteger contre les activites criminelles</li>
  <li>Resoudre les litiges et depanner les problemes</li>
  <li>Repondre aux demandes de service client</li>
</ul>

<h2>4. Divulgation de vos informations</h2>
<p>Nous pouvons partager les informations que nous avons collectees a votre sujet dans certaines situations. Vos informations peuvent etre divulguees comme suit :</p>

<h3>Par la loi ou pour proteger les droits</h3>
<p>Si nous estimons que la divulgation d'informations vous concernant est necessaire pour repondre a une procedure judiciaire, pour enqueter ou remedier a des violations potentielles de nos politiques, ou pour proteger les droits, la propriete et la securite d'autrui, nous pouvons partager vos informations comme permis ou requis par toute loi, regle ou reglementation applicable.</p>

<h3>Fournisseurs de services tiers</h3>
<p>Nous pouvons partager vos informations avec des tiers qui effectuent des services pour nous ou en notre nom, y compris l'analyse de donnees, la livraison d'e-mails, les services d'hebergement, le service client et l'assistance marketing.</p>

<h3>Interactions avec d'autres utilisateurs</h3>
<p>Si vous interagissez avec d'autres utilisateurs du Site, ces utilisateurs peuvent voir votre nom d'utilisateur, votre photo de profil et des descriptions de votre activite.</p>

<h3>Publications en ligne</h3>
<p>Lorsque vous publiez des commentaires, des contributions ou d'autres contenus sur le Site, vos publications peuvent etre vues par tous les utilisateurs et peuvent etre distribuees publiquement en dehors du Site a perpetuite.</p>

<h2>5. Technologies de suivi</h2>

<h3>Cookies et balises Web</h3>
<p>Nous pouvons utiliser des cookies, des balises web, des pixels de suivi et d'autres technologies de suivi sur le Site pour aider a personnaliser le Site et ameliorer votre experience. Lorsque vous accedez au Site, vos informations personnelles ne sont pas collectees par l'utilisation de la technologie de suivi. La plupart des navigateurs sont configures pour accepter les cookies par defaut. Vous pouvez supprimer ou refuser les cookies, mais sachez qu'une telle action pourrait affecter la disponibilite et la fonctionnalite du Site.</p>

<h3>Analyses de site Web</h3>
<p>Nous pouvons egalement nous associer a des fournisseurs tiers selectionnes, tels que Google Analytics, pour permettre des technologies de suivi et des services de remarketing sur le Site par l'utilisation de cookies proprietaires et de cookies tiers, pour, entre autres, analyser et suivre l'utilisation du Site par les utilisateurs, determiner la popularite de certains contenus et mieux comprendre l'activite en ligne.</p>

<h2>6. Sites Web de tiers</h2>
<p>Le Site peut contenir des liens vers des sites Web tiers et des applications d'interet, y compris des publicites et des services externes, qui ne sont pas affilies a nous. Une fois que vous avez utilise ces liens pour quitter le Site, toute information que vous fournissez a ces tiers n'est pas couverte par cette Politique de Confidentialite, et nous ne pouvons garantir la securite et la confidentialite de vos informations.</p>

<h2>7. Securite de vos informations</h2>
<p>Nous utilisons des mesures de securite administratives, techniques et physiques pour aider a proteger vos informations personnelles. Bien que nous ayons pris des mesures raisonnables pour securiser les informations personnelles que vous nous fournissez, veuillez etre conscient que malgre nos efforts, aucune mesure de securite n'est parfaite ou impenetrable, et aucune methode de transmission de donnees ne peut etre garantie contre toute interception ou autre type d'utilisation abusive.</p>

<h2>8. Politique concernant les enfants</h2>
<p>Nous ne sollicitons pas sciemment des informations aupres d'enfants de moins de 13 ans et ne commercialisons pas sciemment aupres d'eux. Si vous apprenez que des donnees ont ete collectees aupres d'enfants de moins de 13 ans, veuillez nous contacter.</p>

<h2>9. Controles pour les fonctionnalites "Ne pas suivre"</h2>
<p>La plupart des navigateurs Web et certains systemes d'exploitation mobiles incluent une fonctionnalite Do-Not-Track ("DNT") ou un parametre que vous pouvez activer pour signaler votre preference en matiere de confidentialite de ne pas avoir de donnees sur vos activites de navigation en ligne surveillees et collectees. Aucune norme technologique uniforme pour la reconnaissance et la mise en oeuvre des signaux DNT n'a ete finalisee. En tant que tel, nous ne repondons actuellement pas aux signaux de navigateur DNT.</p>

<h2>10. Vos droits concernant vos informations personnelles</h2>
<p>Selon votre lieu de residence, vous pouvez avoir les droits suivants concernant vos informations personnelles :</p>
<ul>
  <li>Le droit d'etre informe de la collecte et de l'utilisation de vos informations personnelles</li>
  <li>Le droit d'acceder a vos informations personnelles</li>
  <li>Le droit de rectifier des informations personnelles inexactes</li>
  <li>Le droit de faire effacer vos informations personnelles (dans certaines limites)</li>
  <li>Le droit de restreindre ou de supprimer le traitement de vos informations personnelles</li>
  <li>Le droit a la portabilite des donnees</li>
  <li>Le droit de vous opposer au traitement de vos informations personnelles</li>
</ul>
<p>Si vous souhaitez exercer l'un de ces droits, veuillez nous contacter. Vous pouvez egalement consulter, modifier ou supprimer les informations de votre compte a tout moment en vous connectant aux parametres de votre compte et en mettant a jour votre compte.</p>
    `.trim(),
  },
];

async function main() {
  console.log('Creating footer pages...');

  for (const page of pages) {
    const existing = await prisma.footerPage.findUnique({
      where: { slug: page.slug },
    });

    if (existing) {
      console.log(`Updating page: ${page.title}`);
      await prisma.footerPage.update({
        where: { slug: page.slug },
        data: {
          title: page.title,
          content: page.content,
          order: page.order,
          isVisible: true,
        },
      });
    } else {
      console.log(`Creating page: ${page.title}`);
      await prisma.footerPage.create({
        data: {
          slug: page.slug,
          title: page.title,
          content: page.content,
          order: page.order,
          isVisible: true,
        },
      });
    }
  }

  console.log('Done!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

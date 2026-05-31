const http = require('http');

const API_BASE = 'http://localhost:3088';

async function makeRequest(url, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const options = {
      hostname: parsedUrl.hostname,
      port: parsedUrl.port || 80,
      path: parsedUrl.pathname + parsedUrl.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            resolve(data);
          }
        } else {
          reject(new Error(`Request failed with status ${res.statusCode}: ${data}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTest() {
  console.log('=====================================================');
  console.log('🚀 DEMARRAGE DU TEST D\'INTEGRATION DE BOUT EN BOUT');
  console.log('=====================================================');

  try {
    // Étape 1 : Vérifier la connexion avec la stack Docker
    console.log('\nÉtape 1 : Vérification de la connexion sur http://localhost:3088...');
    const videosInit = await makeRequest(`${API_BASE}/api/videos`);
    console.log(`✅ Connexion réussie ! ${videosInit.length} vidéos trouvées initialement.`);

    // Étape 2 : Seeder la base de données PostgreSQL
    console.log('\nÉtape 2 : Chargement des données de démonstration (POST /api/database/seed)...');
    const seedRes = await makeRequest(`${API_BASE}/api/database/seed`, 'POST');
    console.log(`✅ Seeding réussi ! Message : "${seedRes.message}"`);

    // Étape 3 : Récupérer la liste des vidéos
    console.log('\nÉtape 3 : Récupération des vidéos importées (GET /api/videos)...');
    const videos = await makeRequest(`${API_BASE}/api/videos`);
    console.log(`✅ Récupération réussie. Nombre de vidéos : ${videos.length}`);
    const firstVideo = videos[0];
    console.log(`👉 Vidéo sélectionnée pour le test : "${firstVideo.title}" (ID: ${firstVideo.id})`);

    // Étape 4 : Créer un clip de découpage (DRAFT)
    console.log('\nÉtape 4 : Création d\'un extrait de clip de 5 secondes (POST /api/clips)...');
    const clipPayload = {
      sourceVideoId: firstVideo.id,
      title: "Extrait de test automatisé FFmpeg",
      startTime: 10,
      endTime: 15,
      format: "TikTok 9:16",
      caption: "Ceci est une description de test réel !",
      hashtags: "#test #ffmpeg #docker"
    };
    const createdClip = await makeRequest(`${API_BASE}/api/clips`, 'POST', clipPayload);
    console.log(`✅ Clip créé avec succès ! ID : ${createdClip.id}, Status : "${createdClip.status}"`);

    // Étape 5 : Lancer la génération réelle avec FFmpeg
    console.log('\nÉtape 5 : Lancement de la génération vidéo avec FFmpeg (POST /api/clips/${createdClip.id}/generate)...');
    const generateRes = await makeRequest(`${API_BASE}/api/clips/${createdClip.id}/generate`, 'POST');
    console.log(`✅ Signal de génération envoyé ! Réponse : "${generateRes.message}" (Status : ${generateRes.status})`);

    // Étape 6 & 7 : Attendre la fin du traitement en arrière-plan (polling)
    console.log('\nÉtape 6 & 7 : Surveillance du traitement FFmpeg en arrière-plan...');
    let finalClip = null;
    let attempts = 0;
    const maxAttempts = 15;
    
    while (attempts < maxAttempts) {
      attempts++;
      console.log(`⏱️ Vérification du statut (essai ${attempts}/${maxAttempts})...`);
      finalClip = await makeRequest(`${API_BASE}/api/clips/${createdClip.id}`);
      
      if (finalClip.status === 'READY') {
        console.log(`✅ Clip prêt ! Statut : "${finalClip.status}"`);
        console.log(`👉 URL de la vidéo découpée : "${finalClip.videoUrl}"`);
        break;
      } else if (finalClip.status === 'FAILED') {
        throw new Error(`Le traitement vidéo FFmpeg a échoué dans le conteneur.`);
      }
      
      // Wait 3 seconds before next poll
      await new Promise(resolve => setTimeout(resolve, 3000));
    }

    if (finalClip && finalClip.status === 'READY' && finalClip.videoUrl) {
      // Étape 8 : Vérifier l'accessibilité du fichier de sortie
      console.log('\nÉtape 8 : Vérification de la disponibilité physique du fichier .mp4...');
      await makeRequest(`${API_BASE}${finalClip.videoUrl}`);
      console.log(`✅ Fichier vidéo .mp4 disponible et accessible en téléchargement direct !`);
      
      console.log('\n=====================================================');
      console.log('🏆 TOUS LES TESTS SONT PASSÉS AVEC SUCCÈS (100% OK) !');
      console.log('=====================================================');
    } else {
      throw new Error(`Échec du test : Le traitement a expiré ou le clip n'est pas prêt (Status: ${finalClip ? finalClip.status : 'unknown'})`);
    }

  } catch (err) {
    console.error('\n❌ UNE ERREUR EST SURVENUE DURANT LE TEST :');
    console.error(err.message);
    process.exit(1);
  }
}

runTest();

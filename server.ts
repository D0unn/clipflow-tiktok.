import express from "express";
import path from "path";
import fs from "fs";
import { exec } from "child_process";
import { promisify } from "util";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

const execAsync = promisify(exec);
import { 
  VideoStatus, 
  ClipStatus, 
  CalendarStatus, 
  Clip, 
  SourceVideo, 
  TikTokAccount, 
  ScheduledPost, 
  VideoAnalytics, 
  AppNotification 
} from "./src/types";
import {
  initDatabase,
  clearDatabase,
  seedDatabase,
  getVideos,
  getVideoById,
  insertVideo,
  updateVideoClipsCount,
  getClips,
  getClipById,
  insertClip,
  updateClip,
  deleteClip,
  getAccounts,
  getAccountById,
  insertAccount,
  getScheduledPosts,
  insertScheduledPost,
  updateScheduledPost,
  deleteScheduledPost,
  deleteScheduledPostsByClipId,
  getAnalytics,
  insertAnalytics,
  getNotifications,
  insertNotification,
  markAllNotificationsAsRead,
  clearNotifications,
  logAction
} from "./src/db";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3077;
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Initialize PostgreSQL connection and tables
initDatabase().then(() => {
  console.log("PostgreSQL Database linked and tables verified.");
}).catch(err => {
  console.error("Failed to connect to PostgreSQL:", err);
});

// Initialize Gemini Client
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini API Client linked successfully.");
  } catch (err) {
    console.error("Error initializing Gemini API Client:", err);
  }
} else {
  console.log("No GEMINI_API_KEY found. Simulated fallback will be used.");
}

app.use(express.json());

// Serving Uploaded files
app.use("/uploads", express.static(UPLOAD_DIR));

// ---------------- SERVER HEALTH & API ROUTES ----------------

// Route API - List Source Videos
app.get("/api/videos", async (req, res) => {
  try {
    const videos = await getVideos();
    res.json(videos);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Get Source Video by ID
app.get("/api/videos/:id", async (req, res) => {
  try {
    const video = await getVideoById(req.params.id);
    if (!video) return res.status(404).json({ error: "Vidéo source introuvable" });
    res.json(video);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Upload Local Video Simulation / Live Upload
app.post("/api/videos/upload", async (req, res) => {
  const { title: fileTitle, description: fileDesc, source, duration: fileDur, fileSize, format, resolution, videoUrl } = req.body;
  
  if (!fileTitle) {
    return res.status(400).json({ error: "Le titre de la vidéo est requis." });
  }

  let title = fileTitle;
  let description = fileDesc || "Vidéo importée dans la bibliothèque globale.";
  let duration = Number(fileDur) || 240;
  let thumbnail = "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=600&auto=format&fit=crop&q=60";
  let notes = "Extraction IA Autopilot effectuée avec succès.";
  let generatedClips: any[] = [];

  if (ai) {
    try {
      const prompt = `L'utilisateur a téléversé une vidéo intitulée "${title}" avec la description "${description}".
Génère une réponse sous forme d'un objet JSON strict comportant exactement ces clés :
- title: le titre réaliste et accrocheur de la vidéo (en français)
- description: une description engageante (en français)
- duration: la durée estimée en secondes (comprise entre 60 et 300)
- thumbnail: une URL d'image d'illustration Unsplash pertinente à la thématique de la vidéo
- notes: quelques remarques de montage
- clips: un tableau de 3 clips contenant :
  * title: titre accrocheur pour le clip (français)
  * startTime: en secondes (ex: 12)
  * endTime: en secondes (ex: 42)
  * caption: une légende optimisée pour TikTok (français)
  * hashtags: hashtags pertinents (ex: #viral #montage #tiktok)
  * score: score viral estimé 0-100`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "Tu es un éditeur et monteur vidéo professionnel TikTok. Tu extrais automatiquement les meilleurs extraits d'une vidéo longue. Renvoie UNIQUEMENT le JSON."
        }
      });

      const responseText = aiResponse.text || "{}";
      const parsed = JSON.parse(responseText.trim());
      if (parsed.title) title = parsed.title;
      if (parsed.description) description = parsed.description;
      if (parsed.duration) duration = Number(parsed.duration) || 240;
      if (parsed.thumbnail) thumbnail = parsed.thumbnail;
      if (parsed.notes) notes = parsed.notes;
      if (parsed.clips && Array.isArray(parsed.clips)) {
        generatedClips = parsed.clips;
      }
    } catch (apiErr) {
      console.error("Gemini upload-autopilot API Error:", apiErr);
    }
  }

  // Fallback template clips if Gemini is down or fails
  if (generatedClips.length === 0) {
    generatedClips = [
      {
        title: "⚡ L'erreur majeure à bannir absolument",
        startTime: Math.floor(duration * 0.15),
        endTime: Math.min(Math.floor(duration * 0.15) + 30, duration),
        caption: "Faites attention à ce piège invisible qui détruit votre visibilité !",
        hashtags: "#entrepreneur #conseils #expert",
        score: 93
      },
      {
        title: "🚀 Le hack ultime révélé en direct",
        startTime: Math.floor(duration * 0.5),
        endTime: Math.min(Math.floor(duration * 0.5) + 35, duration),
        caption: "La méthode exacte pour passer de zéro à 10k abonnés en un temps record.",
        hashtags: "#growth #astuces #business",
        score: 89
      }
    ];
  }

  const newVideoId = "v_" + Date.now();
  const newVideo: SourceVideo = {
    id: newVideoId,
    title,
    description,
    source: source || "Téléversement fichier",
    videoUrl: videoUrl || "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    duration,
    fileSize: fileSize || "45 MB",
    format: format || "MP4",
    resolution: resolution || "1920x1080",
    dateImported: new Date().toISOString(),
    thumbnail,
    status: VideoStatus.READY,
    clipsCount: generatedClips.length,
    notes
  };

  try {
    await insertVideo(newVideo);

    // Auto-generate clips
    for (let i = 0; i < generatedClips.length; i++) {
      const gc = generatedClips[i];
      const clipId = `c_up_${Date.now()}_${i}`;
      const clipObj: Clip = {
        id: clipId,
        sourceVideoId: newVideoId,
        title: gc.title,
        startTime: Number(gc.startTime) || 12,
        endTime: Number(gc.endTime) || 42,
        duration: Math.abs((Number(gc.endTime) || 42) - (Number(gc.startTime) || 12)),
        thumbnail: thumbnail,
        videoUrl: newVideo.videoUrl,
        status: ClipStatus.READY,
        format: "TikTok 9:16",
        caption: gc.caption || "Nouvel extrait prometteur",
        hashtags: gc.hashtags || "#viral #clips #reels",
        preset: "Podcast Clip",
        cropMode: "background-blur"
      };
      await insertClip(clipObj);
    }

    // Save notification
    const newNotification: AppNotification = {
      id: "n_" + Date.now(),
      type: "success",
      title: "Vidéo analysée & clips extraits !",
      message: `La vidéo '${title}' a été importée. L'éditeur IA a automatiquement extrait ${generatedClips.length} clips mémorables prêts pour TikTok.`,
      url: `/clip-editor`,
      createdAt: new Date().toISOString(),
      read: false
    };
    await insertNotification(newNotification);

    res.status(201).json(newVideo);
  } catch (err: any) {
    console.error("Error creating video & clips:", err);
    res.status(500).json({ error: err.message });
  }
});

// Route API - Import Video from Link URL (e.g., YouTube, TikTok, MP4)
app.post("/api/videos/import-link", async (req, res) => {
  const { url, title: userTitle } = req.body;
  if (!url) {
    return res.status(400).json({ error: "L'URL de la vidéo est requise." });
  }

  // Choose nice initial defaults
  let title = userTitle || "Analyse de lien en cours...";
  let description = `Vidéo importée depuis le lien : ${url}`;
  let duration = 300; 
  let thumbnail = "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=600&auto=format&fit=crop&q=60";
  let notes = "Généré via importation de lien.";
  let generatedClips: any[] = [];
  
  const SAMPLE_VIDEOS_URLS = {
    saas: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    podcast: "https://storage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
  };

  const isYt = url.includes("youtube") || url.includes("youtu.be");
  const isSaas = url.toLowerCase().includes("saas") || url.toLowerCase().includes("business") || url.toLowerCase().includes("code");
  const resolvedVideoUrl = isSaas ? SAMPLE_VIDEOS_URLS.saas : SAMPLE_VIDEOS_URLS.podcast;

  if (ai) {
    try {
      const prompt = `L'utilisateur a partagé ce lien de vidéo : "${url}". 
Devine de façon extrêmement réaliste le sujet, le titre approprié, la description et suggère 3 extraits intelligents (clips) viraux.

Génère une réponse sous forme d'un objet JSON strict comportant exactement ces clés :
- title: le titre réaliste de la vidéo (ex: "Démo Produit SaaS" ou un titre de podcast/tutoriel selon le lien, en français)
- description: une description engageante et professionnelle (en français)
- duration: la durée estimée en secondes (comprise entre 120 et 600)
- thumbnail: une URL d'image d'illustration Unsplash pertinente à la thématique de la vidéo (ex: tech, podcast, gaming, business etc.)
- notes: quelques notes d'analyse
- clips: un tableau de 3 clips contenant :
  * title: titre accrocheur pour le clip (français)
  * startTime: en secondes (ex: 15)
  * endTime: en secondes (ex: 45)
  * caption: une légende optimisée pour TikTok (français)
  * hashtags: hashtags pertinents (ex: #viral #reels #trend, etc.)
  * score: score viral estimé 0-100`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "Tu es un assistant IA expert d'analyse de médias. Tu convertis les liens web en ressources de clips virales parfaites. Renvoie UNIQUEMENT le JSON."
        }
      });

      const responseText = aiResponse.text || "{}";
      const parsed = JSON.parse(responseText.trim());
      if (parsed.title) title = parsed.title;
      if (parsed.description) description = parsed.description;
      if (parsed.duration) duration = Number(parsed.duration) || 300;
      if (parsed.thumbnail) thumbnail = parsed.thumbnail;
      if (parsed.notes) notes = parsed.notes;
      if (parsed.clips && Array.isArray(parsed.clips)) {
        generatedClips = parsed.clips;
      }
    } catch (apiErr) {
      console.error("Gemini import-link API Error:", apiErr);
    }
  }

  // Fallback if Gemini not available or failed some parts
  if (generatedClips.length === 0) {
    const domain = isYt ? "YouTube" : url.includes("tiktok") ? "TikTok" : "Lien Web";
    title = userTitle || `Analyse Vidéo (${domain})`;
    generatedClips = [
      {
        title: "🔥 L'accroche choc inédite",
        startTime: 10,
        endTime: 38,
        caption: "N'ignorez jamais ce petit détail pour tripler vos vues !",
        hashtags: "#astuce #viral #business",
        score: 91
      },
      {
        title: "💡 La pépite révélée",
        startTime: 110,
        endTime: 145,
        caption: "C'est fou le nombre de personnes qui ne connaissent pas cette technique...",
        hashtags: "#realtalk #conseils #expert",
        score: 87
      }
    ];
  }

  const newVideoId = "v_link_" + Date.now();
  const outputFilename = `downloaded_${Date.now()}.mp4`;
  const outputPath = path.join(UPLOAD_DIR, outputFilename);
  let finalVideoUrl = resolvedVideoUrl;
  let finalFileSize = "Web Import";

  try {
    console.log(`Starting real download of URL: ${url}`);
    // Run yt-dlp to download the video into UPLOAD_DIR
    const downloadCommand = `yt-dlp -f "best[ext=mp4]/best" --no-warnings -o "${outputPath}" "${url}"`;
    await execAsync(downloadCommand);
    console.log(`Video downloaded successfully to ${outputPath}`);
    
    // Check if the file actually exists
    if (fs.existsSync(outputPath)) {
      finalVideoUrl = `/uploads/${outputFilename}`;
      const stats = fs.statSync(outputPath);
      finalFileSize = `${(stats.size / (1024 * 1024)).toFixed(1)} MB`;
    }
  } catch (err) {
    console.error("yt-dlp download failed, falling back to sample video URL:", err);
  }

  const newVideo: SourceVideo = {
    id: newVideoId,
    title,
    description,
    source: "Lien importé: " + url,
    videoUrl: finalVideoUrl,
    duration,
    fileSize: finalFileSize,
    format: "MP4",
    resolution: "1920x1080",
    dateImported: new Date().toISOString(),
    thumbnail,
    status: VideoStatus.READY,
    clipsCount: generatedClips.length,
    notes
  };

  try {
    await insertVideo(newVideo);

    // Add the generated clips to the clips DB!
    for (let i = 0; i < generatedClips.length; i++) {
      const gc = generatedClips[i];
      const clipId = `c_link_${Date.now()}_${i}`;
      const clipObj: Clip = {
        id: clipId,
        sourceVideoId: newVideoId,
        title: gc.title,
        startTime: Number(gc.startTime) || 10,
        endTime: Number(gc.endTime) || 40,
        duration: Math.abs((Number(gc.endTime) || 40) - (Number(gc.startTime) || 10)),
        thumbnail: thumbnail,
        videoUrl: newVideo.videoUrl,
        status: ClipStatus.READY,
        format: "TikTok 9:16",
        caption: gc.caption || "Nouvel extrait prometteur",
        hashtags: gc.hashtags || "#viral #clips #reels",
        preset: "Podcast Clip",
        cropMode: "background-blur"
      };
      await insertClip(clipObj);
    }

    // Add Notification
    const finalNotification: AppNotification = {
      id: "n_link_" + Date.now(),
      type: "success",
      title: "Vidéo et clips importés par lien",
      message: `Le lien '${url}' a été analysé de façon intelligente. ${generatedClips.length} clips en ont été extraits instantanément !`,
      url: `/clip-editor`,
      createdAt: new Date().toISOString(),
      read: false
    };
    await insertNotification(finalNotification);

    res.status(201).json({ video: newVideo, success: true });
  } catch (err: any) {
    console.error("Error importing video by link:", err);
    res.status(500).json({ error: err.message });
  }
});

// Route API - Clear/Reset Database to Start Fresh (Delete all mock data)
app.post("/api/database/clear", async (req, res) => {
  try {
    await clearDatabase();
    
    const initNotif: AppNotification = {
      id: "clean_init",
      type: "success",
      title: "Données réinitialisées",
      message: "Toutes les maquettes et mock data ont été supprimées d'un coup. Votre studio de création est à blanc et prêt !",
      url: "/video-library",
      createdAt: new Date().toISOString(),
      read: false
    };
    await insertNotification(initNotif);
    await logAction("Database cleared by user");

    res.json({ success: true, message: "Espace de travail réinitialisé !" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Seed Database with High Fidelity Demo Data
app.post("/api/database/seed", async (req, res) => {
  try {
    await seedDatabase();
    res.json({ success: true, message: "Données de démonstration chargées avec succès !" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - List Clips
app.get("/api/clips", async (req, res) => {
  try {
    const clips = await getClips();
    res.json(clips);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Get Clip by ID
app.get("/api/clips/:id", async (req, res) => {
  try {
    const clip = await getClipById(req.params.id);
    if (!clip) return res.status(404).json({ error: "Clip introuvable" });
    res.json(clip);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Create Clip
app.post("/api/clips", async (req, res) => {
  const { sourceVideoId, title, startTime, endTime, format, caption, hashtags } = req.body;

  if (!sourceVideoId || !title || startTime === undefined || endTime === undefined) {
    return res.status(400).json({ error: "Paramètres manquants pour la création du clip" });
  }

  const start = Number(startTime);
  const end = Number(endTime);

  if (isNaN(start) || isNaN(end)) {
    return res.status(400).json({ error: "Les temps de début et de fin doivent être des nombres valides" });
  }

  if (start < 0) {
    return res.status(400).json({ error: "Le temps de début ne peut pas être négatif" });
  }

  if (start >= end) {
    return res.status(400).json({ error: "Le début du clip doit être inférieur à sa fin" });
  }

  if (end - start === 0) {
    return res.status(400).json({ error: "La durée du clip ne peut pas être de 0 seconde" });
  }

  try {
    const sourceVideo = await getVideoById(sourceVideoId);
    if (!sourceVideo) return res.status(404).json({ error: "Vidéo source introuvable" });

    if (end > sourceVideo.duration) {
      return res.status(400).json({ error: `La fin du clip (${end}s) dépasse la durée totale de la vidéo source (${sourceVideo.duration}s)` });
    }

    const duration = end - start;
    const newClip: Clip = {
      id: "c_" + Date.now(),
      sourceVideoId,
      title,
      startTime: start,
      endTime: end,
      duration,
      thumbnail: sourceVideo.thumbnail,
      status: ClipStatus.DRAFT,
      format: format || "TikTok 9:16",
      caption: caption || "",
      hashtags: hashtags || "",
      preset: "Podcast Clip",
      cropMode: "background-blur"
    };

    await insertClip(newClip);
    await updateVideoClipsCount(sourceVideoId, 1);

    res.status(201).json(newClip);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Update Clip Settings / Metadata
app.put("/api/clips/:id", async (req, res) => {
  try {
    const updated = await updateClip(req.params.id, req.body);
    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Delete Clip
app.delete("/api/clips/:id", async (req, res) => {
  try {
    const clip = await getClipById(req.params.id);
    if (!clip) return res.status(404).json({ error: "Clip introuvable" });

    // Decrement video source clipsCount
    await updateVideoClipsCount(clip.sourceVideoId, -1);

    // Remove scheduler posts related to this clip
    await deleteScheduledPostsByClipId(req.params.id);

    // Delete clip
    await deleteClip(req.params.id);

    res.json({ success: true, message: "Clip supprimé définitivement (la vidéo source est conservée)" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - EXPort / Clipping simulation with FFmpeg
app.post("/api/clips/:id/generate", async (req, res) => {
  try {
    const clip = await getClipById(req.params.id);
    if (!clip) return res.status(404).json({ error: "Clip introuvable" });

    const sourceVideo = await getVideoById(clip.sourceVideoId);
    if (!sourceVideo) return res.status(404).json({ error: "Vidéo source introuvable" });

    // Update clip status to PROCESSING
    await updateClip(clip.id, { status: ClipStatus.PROCESSING });

    // Send positive initial response to client, background processing continues
    res.json({ success: true, status: "PROCESSING", message: "Génération de clip démarrée" });

    // We run a background job that cuts the video with FFmpeg
    setTimeout(async () => {
      try {
        const bgClip = await getClipById(clip.id);
        if (!bgClip) return; // Clip was deleted during wait time

        let inputPath = sourceVideo.videoUrl;
        
        // Resolve input file path
        if (sourceVideo.videoUrl.startsWith("/uploads/")) {
          inputPath = path.join(process.cwd(), "public", sourceVideo.videoUrl);
        } else if (sourceVideo.videoUrl.startsWith("http://") || sourceVideo.videoUrl.startsWith("https://")) {
          try {
            const parsedUrl = new URL(sourceVideo.videoUrl);
            if (parsedUrl.hostname === "localhost" || parsedUrl.hostname === "127.0.0.1" || parsedUrl.hostname.includes("3077") || parsedUrl.hostname.includes("3088")) {
              inputPath = path.join(process.cwd(), "public", parsedUrl.pathname);
            }
          } catch (e) {
            // Use as is
          }
        }

        const outputFilename = `clip_${bgClip.id}.mp4`;
        const outputPath = path.join(UPLOAD_DIR, outputFilename);
        const finalClipUrl = `/uploads/${outputFilename}`;

        console.log(`Starting real FFmpeg clipping from ${bgClip.startTime}s to ${bgClip.endTime}s`);
        console.log(`Input: ${inputPath}`);
        console.log(`Output: ${outputPath}`);
        console.log(`Crop Mode: ${bgClip.cropMode}`);

        // Select the appropriate FFmpeg filters for high-quality vertical 9:16 reframing
        let filterString = '';
        const mode = bgClip.cropMode || 'background-blur';

        if (mode === 'crop-center') {
          let cropX = -1;
          try {
            console.log("Running automated face detection auto-reframe using OpenCV Haar Cascade...");
            const pyCmd = `python3 autoreframe.py --input "${inputPath}"`;
            const { stdout } = await execAsync(pyCmd);
            const detectedX = parseInt(stdout.trim(), 10);
            if (!isNaN(detectedX) && detectedX >= 0) {
              cropX = detectedX;
              console.log(`Face detected successfully! Optimal crop-center X offset: ${cropX}px`);
            }
          } catch (pyErr) {
            console.error("Face detection failed or timed out. Falling back to center crop:", pyErr);
          }

          if (cropX >= 0) {
            // Face centered 9:16 crop filter
            filterString = `-filter_complex "[0:v]crop=ih*9/16:ih:${cropX}:0,scale=1080:1920[out]" -map "[out]"`;
          } else {
            // Widescreen 16:9 -> Vertical 9:16 standard center crop fallback
            filterString = `-filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[out]" -map "[out]"`;
          }
        } else if (mode === 'fit-borders') {
          // Letterbox to fit into vertical 9:16
          filterString = `-filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:black[out]" -map "[out]"`;
        } else if (mode === 'zoom-in') {
          // Extra close crop
          filterString = `-filter_complex "[0:v]scale=1.5*iw:-1,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920[out]" -map "[out]"`;
        } else {
          // 'background-blur': Scale & crop background to 9:16, apply boxblur, scale foreground to fit, and overlay
          filterString = `-filter_complex "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=20:5[bg];[0:v]scale=1080:-1[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2[out]" -map "[out]"`;
        }

        // Run real FFmpeg Command: Cut, apply vertical filters, and compile with optimized quality parameters
        const ffmpegCmd = `ffmpeg -y -user_agent "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36" -ss ${bgClip.startTime} -to ${bgClip.endTime} -i "${inputPath}" ${filterString} -map 0:a? -c:v libx264 -preset fast -crf 20 -c:a aac -b:a 192k -strict experimental "${outputPath}"`;
        
        await execAsync(ffmpegCmd);
        console.log(`FFmpeg clipping completed: ${outputPath}`);

        // Extract Audio and Transcribe Speech using OpenAI Whisper if an API Key is available
        if (process.env.OPENAI_API_KEY) {
          try {
            console.log("Extracting audio segment for speech-to-text...");
            const audioFilename = `audio_${bgClip.id}.mp3`;
            const audioPath = path.join(UPLOAD_DIR, audioFilename);
            const audioCmd = `ffmpeg -y -i "${outputPath}" -vn -acodec libmp3lame -ac 1 -ar 16000 -b:a 64k "${audioPath}"`;
            await execAsync(audioCmd);

            console.log("Transcribing audio segment using OpenAI Whisper...");
            const formData = new FormData();
            const fileBuffer = fs.readFileSync(audioPath);
            const fileBlob = new Blob([fileBuffer], { type: 'audio/mp3' });
            formData.append('file', fileBlob, 'audio.mp3');
            formData.append('model', 'whisper-1');
            formData.append('response_format', 'verbose_json');

            const whisperResp = await fetch('https://api.openai.com/v1/audio/transcriptions', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
              },
              body: formData
            });

            const whisperData = await whisperResp.json();
            if (whisperData && whisperData.segments) {
              const subtitles = whisperData.segments.map((seg: any, idx: number) => ({
                id: `sub_whisper_${idx}`,
                text: seg.text.trim().toUpperCase(),
                startTime: Math.round(seg.start),
                endTime: Math.round(seg.end)
              }));

              await updateClip(bgClip.id, { subtitles });
              console.log(`Whisper transcription completed! ${subtitles.length} segments transcribed.`);
            }

            // Cleanup local audio file
            if (fs.existsSync(audioPath)) {
              fs.unlinkSync(audioPath);
            }
          } catch (whisperErr) {
            console.error("OpenAI Whisper speech-to-text failed:", whisperErr);
          }
        }

        // Update clip status to READY
        await updateClip(bgClip.id, {
          status: ClipStatus.READY,
          videoUrl: finalClipUrl
        });

        // Add high fidelity Notification
        const finishedNotification: AppNotification = {
          id: "n_finished_" + Date.now(),
          type: "success",
          title: "Exportation terminée",
          message: `La compilation du clip '${bgClip.title}' est terminée ! Résolution 1080x1920 calibrée.`,
          url: `/clips/${bgClip.id}`,
          createdAt: new Date().toISOString(),
          read: false
        };
        await insertNotification(finishedNotification);
      } catch (bgErr) {
        console.error("Error in background clip generator simulation:", bgErr);
        // Fallback or update clip to failed
        try {
          await updateClip(clip.id, { status: ClipStatus.FAILED });
        } catch (dbErr) {
          console.error("Failed to update clip status to FAILED:", dbErr);
        }
      }
    }, 4000);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - GEMINI Auto-Clip suggestions
app.post("/api/clips/auto-suggest", async (req, res) => {
  const { videoId } = req.body;
  if (!videoId) return res.status(400).json({ error: "Paramètre videoId manquant" });

  try {
    const video = await getVideoById(videoId);
    if (!video) return res.status(404).json({ error: "Vidéo source introuvable" });

    // If Gemini API is available, query real insights. Else, return high-fidelity mock suggestions.
    if (ai) {
      try {
        const prompt = `Analyse cette description de vidéo longue pour en extraire 3 meilleurs courts extraits viraux (clips) d'une durée d'environ 15 à 60 secondes.
Titre de la vidéo : ${video.title}
Description : ${video.description}
Durée totale : ${video.duration} secondes
Notes additionnelles : ${video.notes || "Aucune"}

Génère une réponse sous forme d'un tableau JSON d'objets. Chaque objet DOIT comporter STRICTEMENT les clés suivantes :
- title : titre accrocheur suggéré pour le clip (français)
- startTime : position de départ estimée en secondes (nombre entier inférieur à la durée totale, ex: 15)
- endTime : position de fin en secondes (nombre entier supérieur à startTime d'environ 15 à 60s, ex: 45)
- duration : fin - début en secondes (nombre entier)
- score : un score viral potentiel estimé entre 0 et 100 (ex : 85, 92)
- reason : justification de la viralité de cet extrait (français)
- transcript : une phrase accrocheuse fictive représentative de l'extrait pour illustrer sous-titres`;

        const aiResponse = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            systemInstruction: "Tu es un ingénieur en viralité TikTok expert du repurposing vidéo comme OpusClip et CapCut. Tu ne génères aucun texte avant ou après le JSON."
          }
        });

        const responseText = aiResponse.text || "[]";
        try {
          const parsedSuggestions = JSON.parse(responseText.trim());
          return res.json({ success: true, suggestions: parsedSuggestions });
        } catch (parseErr) {
          console.error("Failed to parse Gemini JSON suggestions, fallback to presets", parseErr, responseText);
        }
      } catch (apiErr) {
        console.error("Gemini API suggestion failure:", apiErr);
      }
    }

    // Robust, colorful default AI generator fallback:
    const duration = video.duration || 300;
    const simulatedSuggestions = [
      {
        id: "s_ai_1",
        title: "💡 Le Secret de Réussite de l'Attention",
        startTime: Math.floor(duration * 0.1),
        endTime: Math.min(Math.floor(duration * 0.1) + 35, duration),
        duration: 35,
        score: 94,
        reason: "Le sujet possède une accroche directe et utilise un contraste narratif marquant qui empêche le scrolling invoontaire.",
        transcript: "Si tu n'attrapes pas l'attention dès les 3 premières secondes, t'es mort. C'est mathématique !"
      },
      {
        id: "s_ai_2",
        title: "🔥 Ce Hack Cognitivement Bizarre qui Marche",
        startTime: Math.floor(duration * 0.35),
        endTime: Math.min(Math.floor(duration * 0.35) + 40, duration),
        duration: 40,
        score: 89,
        reason: "Introduction humoristique et révélation d'un outil méconnu, excellent pour amener les sauvegardes de post.",
        transcript: "Il y a un truc que tout le monde fait de travers. Et pourtant, en changeant juste ce détail sur ton setup..."
      },
      {
        id: "s_ai_3",
        title: "🧠 Pourquoi la minorité l'emporte toujours",
        startTime: Math.floor(duration * 0.7),
        endTime: Math.min(Math.floor(duration * 0.7) + 50, duration),
        duration: 50,
        score: 83,
        reason: "Livre une vérité dure et clivante. Va stimuler l'espace commentaires et inciter au débat.",
        transcript: "La vérité que tout le monde ignore sur le business en ligne aujourd'hui. S'il te plaît, n'essaye pas de copier..."
      }
    ];

    res.json({ success: true, suggestions: simulatedSuggestions });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - GEMINI Smart Caption Writer Helper
app.post("/api/clips/generate-caption", async (req, res) => {
  const { title, niche, tone, goal, type } = req.body;

  if (ai) {
    try {
      const prompt = `Rédige une légende TikTok percutante et calibrée pour faire des millions de vues basée sur :
Titre du clip : ${title || "Inconnu"}
Niche de compte : ${niche || "Général"}
Ton réclamé : ${tone || "viral"}
Objectif principal : ${goal || "Engagement et partages"}
Type : ${type || "Podcast"}

Génère une réponse sous format JSON stricte :
{
  "hook": "Une accroche choc de 1 ligne",
  "caption": "Le corps de texte détaillé écrit de manière fluide et aérée avec émojis correspondants",
  "hashtags": "Une suite logique et optimisée de 5 à 7 hashtags pertinents",
  "callToAction": "L'appel à l'action final suggéré pour optimiser l'engagement (ex: Abonne-toi, Écris TON avis en coms...)"
}`;

      const aiResponse = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          systemInstruction: "Tu es un copywriter social-media expert de l'algorithme TikTok. Tu rédiges dans la langue demandée par l' utilisateur (Français ou Anglais) en maximisant le suspens."
        }
      });

      const text = aiResponse.text || "";
      try {
        const result = JSON.parse(text.trim());
        return res.json({ success: true, ...result });
      } catch (e) {
        console.error("Gemini Caption Parse Error:", e, text);
      }
    } catch (err) {
      console.error("Gemini Caption API Error:", err);
    }
  }

  // Simulated AI response copywriter fallbacks
  const fallbackCaptions = {
    hook: `🚨 Arrête de scroller si tu veux percer sur TikTok ! [RÉVÉLATION]`,
    caption: `Voici l'erreur secrète que 95% des créateurs font quand ils éditent des clips de ${type || "contenu"}. \n\nEn appliquant précisément cette technique de rythme, tu augmentes immédiatement ta rétention de +40%, garantissant de passer dans les recommandations For You ! \n\nTu en penses quoi ? Fais-moi signe en bas ! 👇`,
    hashtags: `#${niche || "creation"} #growthtips #capcut #mindset #storytelling #partage #viral`,
    callToAction: `Entre ton avis direct dans les commentaires et SAVE la vidéo pour plus tard !`
  };

  res.json({ success: true, ...fallbackCaptions });
});

// Route API - Accounts Multi-Comptes 
app.get("/api/accounts", async (req, res) => {
  try {
    const accounts = await getAccounts();
    res.json(accounts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/accounts", async (req, res) => {
  const { name, username, niche, avatar, publishMode } = req.body;
  
  if (!username) return res.status(400).json({ error: "username requis" });

  const newAccount: TikTokAccount = {
    id: "acc_" + Date.now(),
    name: name || username,
    username,
    avatar: avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    niche: niche || "Général",
    language: "Français",
    country: "France",
    postFrequency: "3 posts / semaine",
    targetPostsPerDay: 1,
    bestPostTime: "18:00",
    apiConnected: true,
    publishMode: publishMode || "MANUAL_REMINDER_MODE"
  };

  try {
    await insertAccount(newAccount);
    res.status(201).json(newAccount);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Calendar/Scheduler posts
app.get("/api/scheduler", async (req, res) => {
  try {
    const posts = await getScheduledPosts();
    res.json(posts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/scheduler", async (req, res) => {
  const { clipId, tiktokAccountId, caption, hashtags, scheduledAt, timezone, publishMode, notes } = req.body;

  if (!clipId || !tiktokAccountId || !scheduledAt) {
    return res.status(400).json({ error: "clipId, tiktokAccountId et date de planification requis" });
  }

  try {
    // Verify clip is exported and ready
    const clip = await getClipById(clipId);
    if (!clip) return res.status(404).json({ error: "Clip introuvable" });
    
    // Check scheduling conflicts (same account, same hour)
    const proposedDate = new Date(scheduledAt);
    const existingPosts = await getScheduledPosts();
    const conflict = existingPosts.find((p: ScheduledPost) => {
      if (p.tiktokAccountId !== tiktokAccountId) return false;
      if (p.status === CalendarStatus.CANCELLED) return false;
      const existingDate = new Date(p.scheduledAt);
      const diffMs = Math.abs(existingDate.getTime() - proposedDate.getTime());
      return diffMs < 30 * 60 * 1000; // Less than 30 mins difference
    });

    const newPost: ScheduledPost = {
      id: "sp_" + Date.now(),
      clipId,
      tiktokAccountId,
      caption: caption || clip.caption,
      hashtags: hashtags || clip.hashtags,
      scheduledAt,
      timezone: timezone || "Europe/Paris",
      status: CalendarStatus.SCHEDULED,
      publishMode: publishMode || "MANUAL_REMINDER_MODE",
      notes: notes || ""
    };

    await insertScheduledPost(newPost);

    // Mark clip as scheduled
    await updateClip(clipId, {
      status: ClipStatus.SCHEDULED,
      tiktokAccountId,
      scheduledAt
    });

    // Add Notification block
    const schedNotif: AppNotification = {
      id: "n_sched_" + Date.now(),
      type: conflict ? "warning" : "success",
      title: conflict ? "Alerte Conflit de Planning" : "Vidéo planifiée",
      message: conflict 
        ? `Un autre clip est déjà prévu proche de cet horaire. Planification enregistrée avec avertissement.`
        : `Le clip '${clip.title}' est programmé à la publication.`,
      url: "/calendar",
      createdAt: new Date().toISOString(),
      read: false
    };
    await insertNotification(schedNotif);

    res.status(201).json({ success: true, post: newPost, conflict: !!conflict });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Put /api/scheduler/:id - edit or drag-and-drop reschedule
app.put("/api/scheduler/:id", async (req, res) => {
  try {
    const updated = await updateScheduledPost(req.params.id, req.body);
    
    // Sync clip scheduled date if associated
    if (updated.clipId && updated.scheduledAt) {
      await updateClip(updated.clipId, {
        scheduledAt: updated.scheduledAt
      });
    }

    res.json(updated);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete /api/scheduler/:id - cancel scheduled post
app.delete("/api/scheduler/:id", async (req, res) => {
  try {
    const posts = await getScheduledPosts();
    const post = posts.find((p: ScheduledPost) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: "Post planifié introuvable" });
    
    // Revert clip status back to READY
    const clip = await getClipById(post.clipId);
    if (clip && clip.status === ClipStatus.SCHEDULED) {
      await updateClip(clip.id, {
        status: ClipStatus.READY,
        scheduledAt: undefined,
        tiktokAccountId: undefined
      });
    }

    await deleteScheduledPost(req.params.id);
    res.json({ success: true, message: "Planification annulée" });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Get Analytics
app.get("/api/analytics", async (req, res) => {
  try {
    const data = await getAnalytics();
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Route API - Notifications
app.get("/api/notifications", async (req, res) => {
  try {
    const data = await getNotifications();
    res.json(data);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/notifications/read-all", async (req, res) => {
  try {
    await markAllNotificationsAsRead();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/notifications/clear", async (req, res) => {
  try {
    await clearNotifications();
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ---------------- BACKGROUND AUTOMATED CRON SCHEDULER CHECKER ----------------
// Checks every 15 seconds if an active scheduled post has reached or exceeded scheduledAt time.
setInterval(async () => {
  try {
    const now = new Date();
    const posts = await getScheduledPosts();
    const accounts = await getAccounts();

    for (const post of posts) {
      if (post.status === CalendarStatus.SCHEDULED) {
        const schedTime = new Date(post.scheduledAt);
        if (schedTime <= now) {
          const account = accounts.find((a: TikTokAccount) => a.id === post.tiktokAccountId);
          const isAuto = account ? account.publishMode === "AUTO_PUBLISH_ENABLED" && account.apiConnected : false;

          const updatedStatus = isAuto ? CalendarStatus.POSTED : CalendarStatus.REMINDER_SENT;
          await updateScheduledPost(post.id, { status: updatedStatus });

          // Sync related clip
          const clip = await getClipById(post.clipId);
          if (clip) {
            await updateClip(clip.id, {
              status: isAuto ? ClipStatus.POSTED : ClipStatus.READY
            });
          }

          // Generate simulated metric for the posted video
          if (isAuto) {
            const views = Math.floor(Math.random() * 8500) + 150;
            const likes = Math.floor(views * (Math.random() * 0.15 + 0.05));
            const comments = Math.floor(likes * (Math.random() * 0.1));
            const shares = Math.floor(likes * (Math.random() * 0.08));
            const saves = Math.floor(likes * (Math.random() * 0.15));
            const er = parseFloat(((likes + comments + shares + saves) / views * 100).toFixed(1));
            const score = parseFloat((views * 0.4 + likes * 0.2 + comments * 0.15 + shares * 0.15 + saves * 0.1).toFixed(1));

            const newAnalytics: VideoAnalytics = {
              id: "an_" + Date.now() + "_" + Math.floor(Math.random() * 100),
              clipId: post.clipId,
              tiktokAccountId: post.tiktokAccountId,
              views,
              likes,
              comments,
              shares,
              saves,
              engagementRate: er,
              clipScore: score,
              postedAt: now.toISOString(),
              tiktokUrl: `https://www.tiktok.com/@${account?.username || "lorem"}/video/${Date.now()}`
            };
            await insertAnalytics(newAnalytics);
          }

          // Raise pop-up Notification
          const notification: AppNotification = {
            id: "n_alert_" + Date.now() + "_" + Math.floor(Math.random() * 100),
            type: isAuto ? "success" : "warning",
            title: isAuto ? "Publication automatique réussie !" : "Rappel de publication active !",
            message: isAuto 
              ? `Le clip '${clip?.title || "Sujet"}' a été publié automatiquement sur @${account?.username || "TikTok"}.`
              : `C'est l'heure de publier sur @${account?.username || "TikTok"} ! Ouvrez et copiez les légendes.`,
            url: isAuto ? "/analytics" : "/scheduler",
            createdAt: now.toISOString(),
            read: false
          };
          await insertNotification(notification);
        }
      }
    }
  } catch (err) {
    console.error("Error running scheduler checker loop:", err);
  }
}, 15000);

// ---------------- FRONTEND BUILD & MIDDLEWARE SERVING ----------------

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 ClipFlow TikTok full-stack engine running on http://localhost:${PORT}`);
  });
}

startServer();


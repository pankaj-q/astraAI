const GROQ_TRANSCRIPTION_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const TRANSCRIPTION_MODEL = "whisper-large-v3-turbo";

const transcribeAudio = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Audio file is required",
      });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Transcription is not configured",
      });
    }

    const extension = req.file.mimetype.includes("mp4")
      ? "mp4"
      : req.file.mimetype.includes("ogg")
      ? "ogg"
      : req.file.mimetype.includes("wav")
      ? "wav"
      : "webm";

    const form = new FormData();
    form.append(
      "file",
      new Blob([req.file.buffer], { type: req.file.mimetype }),
      `speech.${extension}`
    );
    form.append("model", TRANSCRIPTION_MODEL);
    form.append("response_format", "json");
    form.append("temperature", "0");

    const response = await fetch(GROQ_TRANSCRIPTION_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: form,
    });

    if (!response.ok) {
      console.error("Transcription request failed:", response.status);
      return res.status(502).json({
        success: false,
        message: "Transcription service failed",
      });
    }

    const data = await response.json();
    return res.status(200).json({
      success: true,
      text: (data.text || "").trim(),
    });
  } catch (error) {
    next(error);
  }
};

export default transcribeAudio;

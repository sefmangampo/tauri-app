import { useState, useRef } from "react";
import axios from "axios";
import "./App.css";

interface ImagePreview {
  src: string;
  base64: string;
}

function App() {
  const [resultText, setResultText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [imagePreview, setImagePreview] = useState<ImagePreview | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove data:image/...;base64, prefix
        const base64 = result.split(",")[1];
        resolve(base64);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handleFileSelect = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    setError("");
    setResultText("");
    setIsLoading(true);

    try {
      const base64 = await convertToBase64(file);
      const previewUrl = URL.createObjectURL(file);
      setImagePreview({ src: previewUrl, base64 });

      const response = await axios.post(
        "http://localhost:11434/api/chat",
        {
          model: "qwen3-vl:4b",
          messages: [
            {
              role: "user",
              content: "What is in this image?",
              images: [base64],
            },
          ],
          stream: false,
        }
      );

      setResultText(response.data.message?.content || "No response received");
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Failed to process image"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <main className="container">
      <h1>Welcome to Tauri Image Analyzer</h1>
      <p>Drag and drop an image or click the button below to analyze it with Qwen VL</p>

      <div
        className="drop-zone"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={handleClick}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileInputChange}
          accept="image/*"
          style={{ display: "none" }}
        />
        {imagePreview ? (
          <img src={imagePreview.src} alt="Preview" className="preview-image" />
        ) : (
          <>
            <p>📁 Drag & drop an image here</p>
            <p>or click to browse</p>
          </>
        )}
      </div>

      {isLoading && <p className="loading">Analyzing image...</p>}

      {error && <p className="error">{error}</p>}

      {resultText && (
        <div className="result">
          <h2>Analysis Result:</h2>
          <p>{resultText}</p>
        </div>
      )}
    </main>
  );
}

export default App;

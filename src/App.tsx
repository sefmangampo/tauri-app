import { useState } from "react";
import reactLogo from "./assets/react.svg";
import { invoke } from "@tauri-apps/api/core";
import axios from "axios";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState<"analyzer" | "model1" | "model2">("analyzer");
  
  // Tab 1 (Image Analyzer) state
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  
  // Tab 2 state
  const [greetMsg, setGreetMsg] = useState("");
  const [name, setName] = useState("");
  
  // Tab 3 state
  const [prompt, setPrompt] = useState("");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageError, setImageError] = useState("");

  async function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      // Remove data URL prefix if present
      const cleanBase64 = base64.split(',')[1] || base64;
      setSelectedImage(cleanBase64);
      setAnalysisResult("");
      setAnalysisError("");
    };
    reader.readAsDataURL(file);
  }

  async function analyzeImage() {
    if (!selectedImage) {
      setAnalysisError("Please select an image first");
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError("");
    setAnalysisResult("");

    try {
      const response = await axios.post(
        "http://localhost:11434/api/chat",
        {
          model: "qwen3-vl:4b",
          messages: [
            {
              role: "user",
              content: "What is in this image?",
              images: [selectedImage],
            },
          ],
          stream: false,
        }
      );
      
      const result = response.data?.message?.content || "No response received";
      setAnalysisResult(result);
    } catch (error) {
      setAnalysisError(`Failed to analyze image: ${error}`);
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function greet() {
    // Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
    setGreetMsg(await invoke("greet", { name }));
  }

  async function generateImage() {
    if (!prompt.trim()) {
      setImageError("Please enter a prompt");
      return;
    }
    
    setIsGenerating(true);
    setImageError("");
    setGeneratedImage(null);
    
    try {
      // Call the backend to generate image using x/flux2-klein model
      const imageUrl = await invoke("generate_image", { 
        params: {
          model: "x/flux2-klein",
          prompt 
        }
      });
      setGeneratedImage(imageUrl as string);
    } catch (error) {
      setImageError(`Failed to generate image: ${error}`);
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <main className="container">
      <h1>Welcome to Tauri + React</h1>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab-button ${activeTab === "analyzer" ? "active" : ""}`}
          onClick={() => setActiveTab("analyzer")}
        >
          Image Analyzer
        </button>
        <button
          className={`tab-button ${activeTab === "model1" ? "active" : ""}`}
          onClick={() => setActiveTab("model1")}
        >
          Model 1
        </button>
        <button
          className={`tab-button ${activeTab === "model2" ? "active" : ""}`}
          onClick={() => setActiveTab("model2")}
        >
          Image Generator (x/flux2-klein)
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "analyzer" ? (
        <div className="tab-content">
          <h2>Image Analyzer (qwen3-vl:4b)</h2>
          <div className="row">
            <input
              id="image-input"
              type="file"
              accept="image/*"
              onChange={handleImageSelect}
              disabled={isAnalyzing}
            />
            <button onClick={analyzeImage} disabled={isAnalyzing || !selectedImage}>
              {isAnalyzing ? "Analyzing..." : "Analyze"}
            </button>
          </div>
          
          {selectedImage && (
            <div className="image-preview">
              <h3>Selected Image:</h3>
              <img src={`data:image/jpeg;base64,${selectedImage}`} alt="Selected for analysis" style={{ maxWidth: '512px', maxHeight: '512px' }} />
            </div>
          )}
          
          {analysisError && <p className="error">{analysisError}</p>}
          
          {analysisResult && (
            <div className="analysis-result">
              <h3>Analysis Result:</h3>
              <p>{analysisResult}</p>
            </div>
          )}
        </div>
      ) : activeTab === "model1" ? (
        <div className="tab-content">
          <div className="row">
            <a href="https://vite.dev" target="_blank">
              <img src="/vite.svg" className="logo vite" alt="Vite logo" />
            </a>
            <a href="https://tauri.app" target="_blank">
              <img src="/tauri.svg" className="logo tauri" alt="Tauri logo" />
            </a>
            <a href="https://react.dev" target="_blank">
              <img src={reactLogo} className="logo react" alt="React logo" />
            </a>
          </div>
          <p>Click on the Tauri, Vite, and React logos to learn more.</p>

          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              greet();
            }}
          >
            <input
              id="greet-input"
              onChange={(e) => setName(e.currentTarget.value)}
              placeholder="Enter a name..."
            />
            <button type="submit">Greet</button>
          </form>
          <p>{greetMsg}</p>
        </div>
      ) : (
        <div className="tab-content">
          <h2>Generate Image with x/flux2-klein</h2>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              generateImage();
            }}
          >
            <input
              id="prompt-input"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.currentTarget.value)}
              placeholder="Enter your image prompt..."
              disabled={isGenerating}
            />
            <button type="submit" disabled={isGenerating}>
              {isGenerating ? "Generating..." : "Generate"}
            </button>
          </form>
          
          {imageError && <p className="error">{imageError}</p>}
          
          {generatedImage && (
            <div className="image-preview">
              <h3>Preview:</h3>
              <img src={generatedImage} alt="Generated image" />
            </div>
          )}
        </div>
      )}
    </main>
  );
}

export default App;

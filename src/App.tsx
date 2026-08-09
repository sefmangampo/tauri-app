import { useState } from "react";
import reactLogo from "./assets/react.svg";
import { invoke } from "@tauri-apps/api/core";
import "./App.css";

function App() {
  const [activeTab, setActiveTab] = useState<"model1" | "model2">("model1");
  
  // Tab 1 state
  const [greetMsg, setGreetMsg] = useState("");
  const [name, setName] = useState("");
  
  // Tab 2 state
  const [prompt, setPrompt] = useState("");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [imageError, setImageError] = useState("");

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
        model: "x/flux2-klein",
        prompt 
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
      {activeTab === "model1" ? (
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

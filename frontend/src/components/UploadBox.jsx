import { useRef, useState } from "react";
import { Link } from "react-router-dom";

import { useCareer } from "../context/careerStore";

import {
  UploadCloud,
  FileText,
  Trash2,
  ArrowRight,
} from "lucide-react";

function UploadBox() {
  const inputRef = useRef(null);

  const { careerData, setCareerData } = useCareer();

  const file = careerData.resume;
  const setFile = (resume) =>
    setCareerData((previous) => ({ ...previous, resume }));

  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please upload a PDF file.");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("That file is larger than 5 MB. Please choose a smaller PDF.");
      return;
    }

    setError("");
    setFile(selectedFile);
  };

  const removeFile = () => {
    setFile(null);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <>
      <div
        className={`upload-box ${dragging ? "dragging" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Upload your resume as a PDF"
        onClick={() => inputRef.current.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);

          handleFile(e.dataTransfer.files[0]);
        }}
      >
        <UploadCloud
          size={50}
          className="upload-icon"
        />

        <h2>Drag & Drop Resume</h2>

        <p>or</p>

        <button
          type="button"
          className="browse-btn"
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current.click();
          }}
        >
          Choose PDF
        </button>

        <small>
          Supported: PDF • Maximum Size: 5 MB
        </small>

        <input
          ref={inputRef}
          hidden
          type="file"
          accept=".pdf"
          onChange={(e) =>
            handleFile(e.target.files[0])
          }
        />
      </div>

      {error && (
        <p className="inline-error upload-error" role="alert">
          {error}
        </p>
      )}

      {file && (
        <>
          <div className="file-card">
            <div className="file-left">
              <FileText size={34} />

              <div>
                <h3>{file.name}</h3>

                <p>
                  {(file.size / 1024 / 1024).toFixed(2)}
                  {" "}MB
                </p>

                <span>
                  ✓ Ready for Analysis
                </span>
              </div>
            </div>

            <button
              type="button"
              className="remove-btn"
              onClick={removeFile}
            >
              <Trash2 size={18} />
              Remove
            </button>
          </div>

          <Link
            to="/target"
            className="continue-btn"
          >
            Continue

            <ArrowRight size={18} />
          </Link>
        </>
      )}
    </>
  );
}

export default UploadBox;
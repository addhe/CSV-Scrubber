# AI Employee CSV Cleaner

An ETL tool that uses Google's Gemini Generative AI to clean, structure, and standardize uploaded employee CSV data. Users can upload a messy CSV, have it processed by AI, preview the cleaned data, and download the standardized result.

## Features

- **CSV Upload**: Upload employee data in CSV format.
- **AI-Powered Cleaning**: Leverages the Gemini API to parse unstructured data, correct formats, and fill in missing information based on context.
- **Data Standardization**: Enforces a consistent JSON schema for all processed records.
- **Preview Results**: View the cleaned data in a table before downloading.
- **Error Reporting**: See a list of rows that the AI could not process, along with the corresponding error messages.
- **Download Cleaned Data**: Export the structured data as a new, clean CSV file.

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS
- **AI**: Google Gemini API (`@google/genai`)
- **Testing**: Jest, React Testing Library
- **Deployment**: Docker, Nginx

## Prerequisites

- Docker
- A Google Gemini API Key. You can get one from [Google AI Studio](https://aistudio.google.com/app/apikey).

## How to Run with Docker (Recommended)

This project is configured for easy deployment using Docker. This is the recommended way to run the application.

1.  **Build the Docker image:**
    From the root directory of the project, run:
    ```bash
    docker build -t ai-csv-cleaner .
    ```

2.  **Run the Docker container:**
    You must provide your Gemini API key as an environment variable (`-e API_KEY="..."`).
    ```bash
    docker run -p 8080:80 -e API_KEY="YOUR_GEMINI_API_KEY" ai-csv-cleaner
    ```

3.  **Access the application:**
    Open your browser and navigate to `http://localhost:8080`.

## Local Development (Advanced)

The source code expects the Gemini API key to be available via `process.env.API_KEY`. In a static project like this (without a backend or a build tool like Vite/Webpack), this variable is not automatically available in the browser.

The Docker setup handles this by replacing `process.env.API_KEY` with your actual key before starting the server. If you wish to run the project locally without Docker, you would need to implement a similar mechanism, for example by using a development server that supports environment variable replacement (like `vite`).

### Running Tests

For local development, you can still run the full test suite.

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Run tests:**
    ```bash
    # Run all tests
    npm test

    # Run tests with coverage report
    npm test:coverage
    ```

## How It Works

The application reads an uploaded CSV file in the browser. It splits the file content into individual rows. Each row is then sent to the Gemini API in a batch. The prompt instructs the AI to extract specific employee details and return them in a structured JSON format, conforming to a predefined schema. The application collects the successful JSON responses and any errors, displays a preview, and allows the user to download the cleaned data as a new CSV file.

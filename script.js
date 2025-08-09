// Get references to all the necessary HTML elements
const statusMsg = document.getElementById('status');
const getImageBtn = document.getElementById('getImageBtn');
const imageInput = document.getElementById('imageInput');

// Modal elements
const choiceModal = document.getElementById('choiceModal');
const useCameraBtn = document.getElementById('useCameraBtn');
const uploadFileBtn = document.getElementById('uploadFileBtn');
const closeModalBtn = document.getElementById('closeModalBtn');

// Camera elements
const cameraContainer = document.getElementById('cameraContainer');
const video = document.getElementById('video');
const captureBtn = document.getElementById('captureBtn');

// Image and Canvas elements
const imageContainer = document.getElementById('imageContainer');
const uploadedImg = document.getElementById('uploadedImg');
const canvas = document.getElementById('canvas');

let stream = null;

/**
 * --- MODEL LOADING ---
 */
async function loadModels() {
    const modelUrl = './models'; // Adjust the path to your models directory
    try {
        await faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl);
        statusMsg.textContent = 'Models loaded. Ready to start!';
        getImageBtn.disabled = false;
    } catch (error) {
        statusMsg.textContent = 'Error: Could not load models.';
        console.error("Error loading models:", error);
    }
}

loadModels();

/**
 * --- EVENT LISTENERS ---
 */
getImageBtn.addEventListener('click', () => {
    choiceModal.style.display = 'flex';
});

closeModalBtn.addEventListener('click', () => {
    choiceModal.style.display = 'none';
});

uploadFileBtn.addEventListener('click', () => {
    choiceModal.style.display = 'none';
    imageInput.click();
});

useCameraBtn.addEventListener('click', async () => {
    choiceModal.style.display = 'none';
    await startCamera();
});

captureBtn.addEventListener('click', () => {
    takePicture();
});

imageInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function(event) {
            processImage(event.target.result);
        };
        reader.readAsDataURL(file);
    }
});


/**
 * --- CAMERA FUNCTIONS ---
 */
async function startCamera() {
    try {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        video.srcObject = stream;
        cameraContainer.style.display = 'block';
        imageContainer.style.display = 'none';
        statusMsg.textContent = 'Position your face and take a picture.';
    } catch (err) {
        console.error("Error accessing camera: ", err);
        statusMsg.textContent = 'Error: Could not access the camera.';
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
        stream = null;
        cameraContainer.style.display = 'none';
    }
}

function takePicture() {
    const context = canvas.getContext('2d');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg');
    
    // Stop the camera and process the captured image
    stopCamera();
    processImage(dataUrl);
}

/**
 * --- IMAGE PROCESSING & FACE DETECTION ---
 * @param {string} imageSrc - The source of the image (Data URL from file or camera)
 */
function processImage(imageSrc) {
    imageContainer.style.display = 'block';
    uploadedImg.src = imageSrc;

    uploadedImg.onload = async function() {
        // Clear previous drawings
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        statusMsg.textContent = 'Detecting faces... 🧐';
        getImageBtn.disabled = true;

        try {
            const detections = await faceapi.detectAllFaces(uploadedImg, new faceapi.TinyFaceDetectorOptions());
            
            // Prepare canvas and resize detections
            const displaySize = { width: uploadedImg.width, height: uploadedImg.height };
            faceapi.matchDimensions(canvas, displaySize);
            const resizedDetections = faceapi.resizeResults(detections, displaySize);

            // Draw detections
            faceapi.draw.drawDetections(canvas, resizedDetections);
            
            statusMsg.textContent = `Found ${detections.length} face(s)!`;
            console.log("Detections:", resizedDetections);
        } catch (error) {
            statusMsg.textContent = 'An error occurred during detection.';
            console.error("Face detection failed:", error);
        } finally {
            getImageBtn.disabled = false;
        }
    };
}
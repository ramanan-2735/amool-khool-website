// Configuration
const TOTAL_FRAMES = 240;
const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderText = document.getElementById('loader-text');
const overlayText = document.getElementById('overlay-text');

// Array to store preloaded Image objects
const images = [];
let loadedCount = 0;

// Navbar element
const navbar = document.querySelector('nav');

// Setup image frame path
function getFramePath(index) {
    const paddedIndex = String(index).padStart(3, '0');
    return `frames/ezgif-frame-${paddedIndex}.jpg`;
}

// Fit & center images inside canvas preserving aspect ratio
function drawImageToCanvas(img) {
    if (!img || !img.complete) return;
    
    const scale = window.devicePixelRatio || 1;
    
    // Use logical width/height for layout calculations
    const logicalWidth = canvas.width / scale;
    const logicalHeight = canvas.height / scale;
    
    // Clear canvas (clear using scaled dimensions because of ctx.scale)
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);
    
    const imgWidth = img.width;
    const imgHeight = img.height;
    
    // Calculate aspect ratio
    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = logicalWidth / logicalHeight;
    
    let drawWidth, drawHeight, drawX, drawY;
    
    if (imgRatio > canvasRatio) {
        // Image is wider than canvas
        drawWidth = logicalWidth;
        drawHeight = logicalWidth / imgRatio;
        drawX = 0;
        drawY = (logicalHeight - drawHeight) / 2;
    } else {
        // Image is taller than canvas
        drawHeight = logicalHeight;
        drawWidth = logicalHeight * imgRatio;
        drawX = (logicalWidth - drawWidth) / 2;
        drawY = 0;
    }
    
    // Draw directly using logical bounds (ctx scaling takes care of physical pixel size)
    ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
}

// Adjust canvas dimensions for high DPI displays
function resizeCanvas() {
    const scale = window.devicePixelRatio || 1;
    const width = canvas.parentElement.clientWidth;
    const height = canvas.parentElement.clientHeight;
    
    canvas.width = width * scale;
    canvas.height = height * scale;
    
    // Reset transform matrix and apply current scale factor
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(scale, scale);
    
    // Redraw current active frame
    const currentFrame = getCurrentFrameIndex();
    if (images[currentFrame]) {
        drawImageToCanvas(images[currentFrame]);
    }
}

// Calculate frame index based on scroll position
function getCurrentFrameIndex() {
    const scrollTop = window.scrollY;
    
    // Calculate scrollable range of the sticky hero section specifically
    const heroSection = document.querySelector('.hero-section');
    const maxScroll = heroSection ? heroSection.offsetHeight - window.innerHeight : 0;
    if (maxScroll <= 0) return 0;
    
    const scrollFraction = scrollTop / maxScroll;
    
    // Map scroll progress to image indices (0 to TOTAL_FRAMES - 1)
    const frameIndex = Math.min(
        TOTAL_FRAMES - 1,
        Math.floor(scrollFraction * TOTAL_FRAMES)
    );
    
    return frameIndex;
}

// Handle scroll progress rendering
function handleScroll() {
    const scrollTop = window.scrollY;
    const heroSection = document.querySelector('.hero-section');
    const maxScroll = heroSection ? heroSection.offsetHeight - window.innerHeight : 0;
    const scrollFraction = maxScroll > 0 ? scrollTop / maxScroll : 0;
    
    // Scroll-driven animation frame draw
    const frameIndex = Math.min(
        TOTAL_FRAMES - 1,
        Math.floor(scrollFraction * TOTAL_FRAMES)
    );
    
    if (images[frameIndex]) {
        drawImageToCanvas(images[frameIndex]);
    }
    
    // Text animation: Fade in at start, fade out slowly as user scrolls 30% of the section.
    const fadeThreshold = 0.30; 
    
    if (scrollFraction <= fadeThreshold) {
        // Smoothly fade from 1 to 0
        const opacity = 1 - (scrollFraction / fadeThreshold);
        overlayText.style.opacity = opacity;
        overlayText.style.transform = `translate(-50%, -50%) scale(${0.95 + opacity * 0.05})`;
    } else {
        overlayText.style.opacity = 0;
    }

    // Navbar visibility: hide during animation (scrollFraction < 1), show when animation ends
    if (navbar) {
        if (scrollFraction < 1) {
            // Inside scroll animation — hide navbar
            navbar.style.opacity = '0';
            navbar.style.pointerEvents = 'none';
            navbar.style.transform = 'translateY(-100%)';
        } else {
            // Animation complete — reveal navbar with slide-down effect
            navbar.style.opacity = '1';
            navbar.style.pointerEvents = '';
            navbar.style.transform = 'translateY(0)';
        }
    }
}

// Preload all 240 frames
function preloadImages() {
    return new Promise((resolve) => {
        for (let i = 1; i <= TOTAL_FRAMES; i++) {
            const img = new Image();
            img.src = getFramePath(i);
            img.onload = () => {
                loadedCount++;
                const progress = Math.round((loadedCount / TOTAL_FRAMES) * 100);
                
                // Update loader UI
                loaderBar.style.width = `${progress}%`;
                loaderText.textContent = `${progress}%`;
                
                // Once enough frames (or all) are loaded, allow entrance
                if (loadedCount === TOTAL_FRAMES) {
                    setTimeout(() => {
                        loader.classList.add('fade-out');
                        resolve();
                    }, 500);
                }
            };
            img.onerror = () => {
                // Keep progress moving even if a frame fails
                loadedCount++;
                if (loadedCount === TOTAL_FRAMES) {
                    loader.classList.add('fade-out');
                    resolve();
                }
            };
            images.push(img);
        }
    });
}

// Initial trigger
async function init() {
    // Listen for resize
    window.addEventListener('resize', resizeCanvas);
    
    // Start preloading
    await preloadImages();
    
    // Initialize canvas sizes
    resizeCanvas();
    
    // Initial draw
    if (images[0]) {
        drawImageToCanvas(images[0]);
    }
    
    // Setup optimized scroll listener
    let ticking = false;
    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                handleScroll();
                ticking = false;
            });
            ticking = true;
        }
    });
}

// Start execution
init();

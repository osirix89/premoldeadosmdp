// Configuración externa: config.js define únicamente las categorías activas.
const mediaConfig = window.mediaConfig || {
    premoldeados: { folder: 'images_1', manualMedia: [] },
    global: {
        transitionSpeed: 800,
        showMediaTypeIndicator: true,
        autoSlide: false,
        autoSlideInterval: 7000
    }
};

// Estado de los carruseles activos.
const carousels = {
    premoldeados: {
        mediaList: [],
        currentSlide: 0,
        container: null,
        slideElement: null,
        indicatorsContainer: null,
        mediaTypeIndicator: null
    }
};

let currentCategory = 'premoldeados';

// Elementos del DOM
const currentYearElement = document.getElementById('currentYear');
const leavesBackground = document.getElementById('leaves-background');
const tabButtons = document.querySelectorAll('.tab-btn');

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    // Establecer año actual en el footer
    if (currentYearElement) currentYearElement.textContent = new Date().getFullYear();
    
    // Crear partículas de plantas/hojas
    if (leavesBackground) createLeaves();
    
    // Inicializar todos los carruseles
    initAllCarousels();
    
    // Configurar event listeners para pestañas
    setupTabs();
    
    console.log('🚀 Sistema de carruseles iniciado correctamente');
    console.log(`📊 Configuración cargada: ${Object.keys(mediaConfig).filter(k => k !== 'global').length} categorías`);
});

// Crear partículas de plantas/hojas
function createLeaves() {
    const leafCount = 25;
    
    for (let i = 0; i < leafCount; i++) {
        const leaf = document.createElement('div');
        leaf.classList.add('leaf-particle');
        
        const size = Math.random() * 20 + 10;
        leaf.style.width = `${size}px`;
        leaf.style.height = `${size}px`;
        
        leaf.style.left = `${Math.random() * 100}%`;
        leaf.style.opacity = Math.random() * 0.4 + 0.1;
        
        const duration = Math.random() * 25 + 15;
        const delay = Math.random() * 3;
        leaf.style.animationDuration = `${duration}s`;
        leaf.style.animationDelay = `${delay}s`;
        
        leavesBackground.appendChild(leaf);
    }
}

// Inicializar todos los carruseles
async function initAllCarousels() {
    console.log('🔄 Inicializando carruseles...');
    
    for (const category in carousels) {
        // Verificar si la categoría existe en la configuración
        if (!mediaConfig[category]) {
            console.warn(`⚠️ Categoría ${category} no encontrada en configuración, usando valores por defecto`);
            mediaConfig[category] = { folder: 'images_1', manualMedia: [] };
        }
        
        // Obtener referencias a los elementos del carrusel
        const container = document.getElementById(`carousel-${category}`);
        if (!container) {
            console.warn(`⚠️ No existe el contenedor #carousel-${category}; se omite esta categoría.`);
            continue;
        }
        const slideElement = container.querySelector('.carousel-slide');
        const indicatorsContainer = container.querySelector('.carousel-indicators');
        const mediaTypeIndicator = container.querySelector('.media-type-indicator');
        if (!slideElement || !indicatorsContainer) {
            console.warn(`⚠️ El carrusel ${category} no tiene todos sus elementos requeridos.`);
            continue;
        }
        
        // Guardar referencias
        carousels[category].container = container;
        carousels[category].slideElement = slideElement;
        carousels[category].indicatorsContainer = indicatorsContainer;
        carousels[category].mediaTypeIndicator = mediaTypeIndicator;
        
        // Ocultar indicador de tipo de medio si está desactivado en configuración
        if (mediaTypeIndicator && mediaConfig.global && !mediaConfig.global.showMediaTypeIndicator) {
            mediaTypeIndicator.style.display = 'none';
        }
        
        // Cargar medios para esta categoría
        await loadMediaList(category);
        
        // Configurar event listeners para este carrusel
        setupCarouselEvents(category);
    }
    
    console.log('✅ Todos los carruseles inicializados');
}

// Cargar lista de medios para una categoría específica
async function loadMediaList(category) {
    try {
        console.log(`📝 Generando lista de medios para ${category}...`);
        carousels[category].mediaList = await generateDynamicMediaList(category);
        
        // Crear carrusel con los medios
        createCarousel(category);
        
    } catch (error) {
        console.error(`Error en loadMediaList para ${category}:`, error);
        createFallbackCarousel(category);
    }
}

// Generar lista dinámica de medios para una categoría
async function generateDynamicMediaList(category) {
    const config = mediaConfig[category];
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const dynamicList = [];
    const maxImagesToCheck = 11;
    
    console.log(`🌿 Buscando imágenes en ${config.folder}...`);

    // Manifiesto editable: evita decenas de peticiones a archivos inexistentes.
    let manifestLoaded = false;
    try {
        const response = await fetch('gallery.json', {cache: 'no-cache'});
        if (!response.ok) throw new Error('No hay manifiesto');
        const photos = await response.json();
        if (!Array.isArray(photos)) throw new Error('Formato inválido');
        for (const photo of photos) {
            if (typeof photo.url === 'string' && /^images_1\/[a-zA-Z0-9_.%~()-]+\.(jpg|jpeg|png|webp)$/i.test(photo.url)) {
                dynamicList.push({type:'image',url:photo.url,title:typeof photo.title==='string'?photo.title:'Obra de El Patagónico',width:photo.width,height:photo.height,category});
            }
        }
        manifestLoaded = true;
    } catch (error) { console.warn('Usando detección anterior', error); }
    if (!manifestLoaded) {
    // Buscar imágenes automáticamente
    for (let i = 1; i <= maxImagesToCheck; i++) {
        for (const ext of imageExtensions) {
            const imagePath = `${config.folder}/${i}${ext}`;
            if (await mediaExists(imagePath)) {
                dynamicList.push({ 
                    type: 'image', 
                    url: imagePath,
                    title: `${category.charAt(0).toUpperCase() + category.slice(1)} - Imagen ${i}`,
                    category: category
                });
                console.log(`✅ Imagen encontrada: ${imagePath}`);
                break;
            }
        }
    }

    }

    // Agregar medios manuales (videos de YouTube)
    if (config.manualMedia && config.manualMedia.length > 0) {
        console.log(`🎥 Agregando ${config.manualMedia.length} videos de YouTube para ${category}...`);
        config.manualMedia.forEach(media => {
            dynamicList.push({
                type: 'youtube',
                id: media.id,
                title: media.title || `${category.charAt(0).toUpperCase() + category.slice(1)} - Video`,
                category: category
            });
            console.log(`✅ Video agregado: ${media.id} - "${media.title}"`);
        });
    }

    // Si no hay medios, usar un placeholder
    if (dynamicList.length === 0) {
        console.warn(`⚠️ No se encontraron medios para ${category}, usando placeholder`);
        dynamicList.push({
            type: 'image',
            url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxMjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjEyMDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjMWExYTFhIi8+CjxwYXRoIGQ9Ik00MDAgMjAwTDgwMCAyMDBMODAwIDQwMEw0MDAgNDAwTDQwMCAyMDBaIiBmaWxsPSIjNGE3YzNhIiBmaWxsLW9wYWNpdHk9IjAuMiIvPgo8Y2lyY2xlIGN4PSI2MDAiIGN5PSIzMDAiIHI9IjYwIiBmaWxsPSIjOGI3MzU1IiBmaWxsLW9wYWNpdHk9IjAuMyIvPgo8dGV4dCB4PSI2MDAiIHk9IjM1MCIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2U4ZThlOCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjI0Ij5QcmVtb2xkZWFkb3M8L3RleHQ+Cjx0ZXh0IHg9IjYwMCIgeT0iNDAwIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjYTBhMGEwIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTgiPkVsIFBhdGFnw7NuaWNvPC90ZXh0Pgo8L3N2Zz4=',
            title: `Premoldeados el Patagónico - ${category.charAt(0).toUpperCase() + category.slice(1)}`,
            category: category
        });
    }

    // Mezclar la lista para intercalar imágenes y videos (opcional)
    const shuffledList = dynamicList; // Orden estable: coincide con el orden de archivos y videos en config.js.
    
    console.log(`✅ ${category}: ${shuffledList.length} medios cargados (${shuffledList.filter(m => m.type === 'image').length} imágenes, ${shuffledList.filter(m => m.type === 'youtube').length} videos)`);
    return shuffledList;
}

// Función para mezclar array
function shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Verificar si un medio existe
function mediaExists(url) {
    return new Promise((resolve) => {
        if (url.startsWith('data:')) {
            resolve(true);
            return;
        }
        
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url;
        
        setTimeout(() => resolve(false), 500);
    });
}

// Crear carrusel con medios de respaldo
function createFallbackCarousel(category) {
    carousels[category].mediaList = [
        {
            type: 'image',
            url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxMjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjEyMDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjMWExYTFhIi8+CjxwYXRoIGQ9Ik00MDAgMjAwTDgwMCAyMDBMODAwIDQwMEw0MDAgNDAwTDQwMCAyMDBaIiBmaWxsPSIjNGE3YzNhIiBmaWxsLW9wYWNpdHk9IjAuMiIvPgo8Y2lyY2xlIGN4PSI2MDAiIGN5PSIzMDAiIHI9IjYwIiBmaWxsPSIjOGI3MzU1IiBmaWxsLW9wYWNpdHk9IjAuMyIvPgo8dGV4dCB4PSI2MDAiIHk9IjM1MCIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2U4ZThlOCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjI0Ij5QcmVtb2xkZWFkb3M8L3RleHQ+Cjwvc3ZnPg==',
            title: `Premoldeados el Patagónico - ${category}`,
            category: category
        }
    ];
    
    createCarousel(category);
}

// Crear carrusel para una categoría específica
function createCarousel(category) {
    const carousel = carousels[category];
    const { slideElement, indicatorsContainer, mediaTypeIndicator } = carousel;
    
    // Limpiar contenedores
    slideElement.innerHTML = '';
    indicatorsContainer.innerHTML = '';

    // Crear contenedores de medios e indicadores
    carousel.mediaList.forEach((media, index) => {
        // Crear contenedor de medio
        const mediaContainer = document.createElement('div');
        mediaContainer.className = 'media-container';
        mediaContainer.setAttribute('data-index', index);
        mediaContainer.setAttribute('data-type', media.type);
        mediaContainer.setAttribute('data-category', media.category);
        
        // Agregar placeholder de carga
        const placeholder = document.createElement('div');
        placeholder.className = 'media-placeholder';
        placeholder.innerHTML = `
            <div class="loading-spinner"></div>
            <div class="loading-text">Cargando ${category} - ${index + 1}/${carousel.mediaList.length}</div>
            <div class="progress-bar">
                <div class="progress-fill" id="progress-${category}-${index}"></div>
            </div>
        `;
        
        let mediaElement;
        
        if (media.type === 'image') {
            mediaElement = document.createElement('img');
            mediaElement.alt = media.title;
            mediaElement.title = media.title;
            mediaElement.decoding = 'async';
            if (Number.isInteger(media.width) && media.width > 0) mediaElement.width = media.width;
            if (Number.isInteger(media.height) && media.height > 0) mediaElement.height = media.height;
        } else if (media.type === 'youtube') {
            mediaElement = document.createElement('iframe');
            mediaElement.dataset.src = `https://www.youtube.com/embed/${media.id}?rel=0&modestbranding=1&showinfo=0&autoplay=0`;
            mediaElement.frameBorder = '0';
            mediaElement.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture';
            mediaElement.allowFullscreen = true;
            mediaElement.title = media.title;
            mediaElement.dataset.youtubeId = media.id;
        }
        
        if (mediaElement) {
            mediaElement.style.display = 'none';
            
            if (media.type === 'image') {
                mediaElement.onload = function() {
                    this.style.display = 'block';
                    this.classList.add('loaded');
                    placeholder.style.display = 'none';
                    
                    const progressFill = document.getElementById(`progress-${category}-${index}`);
                    if (progressFill) progressFill.style.width = '100%';
                    
                    console.log(`✅ ${category} - Imagen ${index + 1} cargada: "${media.title}"`);
                };
                
                mediaElement.onerror = function() {
                    console.warn(`❌ Imagen no encontrada: ${media.url}`);
                    
                    this.onerror = null;
                    this.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI2MDAiIHZpZXdCb3g9IjAgMCAxMjAwIDYwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjEyMDAiIGhlaWdodD0iNjAwIiBmaWxsPSIjMWExYTFhIi8+CjxwYXRoIGQ9Ik00MDAgMjAwTDgwMCAyMDBMODAwIDQwMEw0MDAgNDAwTDQwMCAyMDBaIiBmaWxsPSIjNGE3YzNhIiBmaWxsLW9wYWNpdHk9IjAuMiIvPgo8Y2lyY2xlIGN4PSI2MDAiIGN5PSIzMDAiIHI9IjYwIiBmaWxsPSIjOGI3MzU1IiBmaWxsLW9wYWNpdHk9IjAuMyIvPgo8dGV4dCB4PSI2MDAiIHk9IjM1MCIgZG9taW5hbnQtYmFzZWxpbmU9Im1pZGRsZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2U4ZThlOCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjI0Ij5QcmVtb2xkZWFkb3M8L3RleHQ+Cjwvc3ZnPg==';
                    this.style.display = 'block';
                    this.classList.add('loaded');
                    placeholder.style.display = 'none';
                };
                
                mediaElement.dataset.src = media.url;
            } else if (media.type === 'youtube') {
                mediaElement.onload = function() {
                    if (this.dataset.src) return;
                    this.style.display = 'block';
                    this.classList.add('loaded');
                    placeholder.style.display = 'none';
                    
                    const progressFill = document.getElementById(`progress-${category}-${index}`);
                    if (progressFill) progressFill.style.width = '100%';
                    
                    console.log(`✅ ${category} - Video de YouTube ${index + 1} cargado: "${media.title}"`);
                };
            }
            
            mediaContainer.appendChild(placeholder);
            mediaContainer.appendChild(mediaElement);
        } else {
            mediaContainer.appendChild(placeholder);
        }
        
        slideElement.appendChild(mediaContainer);

        // Crear indicador
        const indicator = document.createElement('span');
        indicator.className = 'indicator';
        if (index === 0) indicator.classList.add('active');
        indicator.setAttribute('data-index', index);
        indicator.setAttribute('data-category', category);
        
        // Agregar tooltip con el título del medio
        indicator.title = media.title;
        
        if (media.type === 'youtube') {
            indicator.innerHTML = '🎬';
            indicator.style.fontSize = '12px';
            indicator.style.lineHeight = '14px';
            indicator.style.textAlign = 'center';
        }
        
        indicatorsContainer.appendChild(indicator);
    });

    // Actualizar el carrusel
    updateCarousel(category);
    updateMediaTypeIndicator(category);
}

// Configurar event listeners para las pestañas principales.
function setupTabs() {
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            const category = this.getAttribute('data-tab');
            if (!category || this.classList.contains('active')) return;

            const currentCarousel = carousels[currentCategory];
            if (currentCarousel && currentCarousel.slideElement) {
                const currentMediaContainer = currentCarousel.slideElement.querySelector(
                    `.media-container[data-index="${currentCarousel.currentSlide}"]`
                );
                const currentIframe = currentMediaContainer?.querySelector('iframe');
                if (currentIframe) pauseYouTubeVideo(currentIframe);
            }

            tabButtons.forEach(btn => {
                btn.classList.remove('active');
                btn.setAttribute('aria-selected', 'false');
            });
            document.querySelectorAll('.carousel-wrapper, .about-section').forEach(section => {
                section.classList.remove('active');
            });

            this.classList.add('active');
            this.setAttribute('aria-selected', 'true');

            if (category === 'sobre-nosotros') {
                const aboutSection = document.getElementById('section-sobre-nosotros');
                if (aboutSection) aboutSection.classList.add('active');
            } else {
                const selectedCarousel = document.getElementById(`carousel-${category}`);
                if (selectedCarousel) {
                    selectedCarousel.classList.add('active');
                    if (carousels[category]) updateMediaTypeIndicator(category);
                }
            }
            currentCategory = category;
            console.log(`🔁 Cambiado a sección: ${category}`);
        });
    });
}

// Configurar event listeners para un carrusel específico
function setupCarouselEvents(category) {
    const carousel = carousels[category];
    const container = carousel.container;
    
    // Botones de navegación
    const prevBtn = container.querySelector('.prev-btn');
    const nextBtn = container.querySelector('.next-btn');
    const indicators = container.querySelectorAll('.indicator');
    
    prevBtn.addEventListener('click', () => navigateCarousel(category, -1));
    nextBtn.addEventListener('click', () => navigateCarousel(category, 1));
    
    // Indicadores
    indicators.forEach(indicator => {
        indicator.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            goToSlide(category, index);
        });
    });

    // Navegación con teclado (solo para el carrusel activo)
    document.addEventListener('keydown', function(e) {
        if (!carousel.container.classList.contains('active')) return;
        
        if (e.key === 'ArrowLeft') navigateCarousel(category, -1);
        if (e.key === 'ArrowRight') navigateCarousel(category, 1);
        if (e.key === 'Home') goToSlide(category, 0);
        if (e.key === 'End') goToSlide(category, carousel.mediaList.length - 1);
    });

    // Navegación táctil
    let touchStartX = 0;
    let touchEndX = 0;
    
    carousel.slideElement.addEventListener('touchstart', function(e) {
        if (!carousel.container.classList.contains('active')) return;
        touchStartX = e.changedTouches[0].screenX;
    }, {passive: true});
    
    carousel.slideElement.addEventListener('touchend', function(e) {
        if (!carousel.container.classList.contains('active')) return;
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe(category);
    }, {passive: true});
    
    function handleSwipe(cat) {
        const swipeThreshold = 50;
        
        if (touchEndX < touchStartX - swipeThreshold) {
            navigateCarousel(cat, 1);
        }
        
        if (touchEndX > touchStartX + swipeThreshold) {
            navigateCarousel(cat, -1);
        }
    }
}

// Navegar en el carrusel
function navigateCarousel(category, direction) {
    const carousel = carousels[category];
    if (!carousel || !carousel.slideElement) return;
    
    // Pausar video actual si es un video de YouTube
    const currentMediaContainer = carousel.slideElement.querySelector(`.media-container[data-index="${carousel.currentSlide}"]`);
    if (currentMediaContainer) {
        const currentIframe = currentMediaContainer.querySelector('iframe');
        if (currentIframe) {
            pauseYouTubeVideo(currentIframe);
        }
    }
    
    // Calcular nuevo índice
    const newIndex = (carousel.currentSlide + direction + carousel.mediaList.length) % carousel.mediaList.length;
    goToSlide(category, newIndex);
}

// Ir a slide específico
function goToSlide(category, index) {
    const carousel = carousels[category];
    if (!carousel || index < 0 || index >= carousel.mediaList.length) return;
    
    // Pausar video actual si es un video de YouTube
    const currentMediaContainer = carousel.slideElement.querySelector(`.media-container[data-index="${carousel.currentSlide}"]`);
    if (currentMediaContainer) {
        const currentIframe = currentMediaContainer.querySelector('iframe');
        if (currentIframe) {
            pauseYouTubeVideo(currentIframe);
        }
    }
    
    carousel.currentSlide = index;
    updateCarousel(category);
    updateMediaTypeIndicator(category);
}

// Actualizar carrusel
function updateCarousel(category) {
    const carousel = carousels[category];
    if (!carousel || !carousel.slideElement) return;
    
    const activeMedia = carousel.slideElement.querySelector(`.media-container[data-index="${carousel.currentSlide}"] [data-src]`);
    if (activeMedia) {
        const source = activeMedia.dataset.src;
        delete activeMedia.dataset.src;
        activeMedia.src = source;
    }
    const slideWidth = carousel.slideElement.clientWidth;
    carousel.slideElement.style.transform = `translateX(${-slideWidth * carousel.currentSlide}px)`;
    
    // Contador editorial de la galería.
    const counter = document.getElementById('galleryCount');
    if (counter) counter.textContent = `${String(carousel.currentSlide + 1).padStart(2, '0')} / ${String(carousel.mediaList.length).padStart(2, '0')}`;

    // Actualizar indicadores
    const indicators = carousel.container.querySelectorAll('.indicator');
    indicators.forEach((indicator, index) => {
        indicator.classList.toggle('active', index === carousel.currentSlide);
    });
}

// Actualizar indicador de tipo de medio
function updateMediaTypeIndicator(category) {
    const carousel = carousels[category];
    if (!carousel || !carousel.mediaTypeIndicator) return;
    
    const currentMedia = carousel.mediaList[carousel.currentSlide];
    if (!currentMedia) return;
    
    const icon = carousel.mediaTypeIndicator.querySelector('.media-type-icon');
    const text = carousel.mediaTypeIndicator.querySelector('.media-type-text');
    
    if (currentMedia.type === 'image') {
        icon.textContent = '📷';
        text.textContent = 'Imagen';
    } else if (currentMedia.type === 'youtube') {
        icon.textContent = '🎬';
        text.textContent = 'Video';
    }
}

// Pausar video de YouTube
function pauseYouTubeVideo(iframe) {
    if (!iframe || !iframe.src.includes('youtube.com')) return;
    
    const youtubeId = iframe.dataset.youtubeId;
    if (youtubeId) {
        // Cambiar la URL para pausar el video
        iframe.src = `https://www.youtube.com/embed/${youtubeId}?rel=0&modestbranding=1&showinfo=0&autoplay=0`;
        console.log(`⏸️ Video de YouTube pausado: ${youtubeId}`);
    }
}

// Hacer el carrusel responsive
window.addEventListener('resize', function() {
    for (const category in carousels) {
        updateCarousel(category);
    }
});

// Función para agregar videos manualmente desde consola (para desarrollo)
window.addYouTubeVideo = function(category, videoId, title = 'Video') {
    if (!mediaConfig[category]) {
        console.error(`❌ Categoría ${category} no encontrada`);
        return;
    }
    
    if (!mediaConfig[category].manualMedia) {
        mediaConfig[category].manualMedia = [];
    }
    
    mediaConfig[category].manualMedia.push({
        type: 'youtube',
        id: videoId,
        title: title
    });
    
    // Recargar la categoría
    loadMediaList(category);
    console.log(`✅ Video de YouTube agregado a ${category}: ${videoId} - "${title}"`);
};

// Función para recargar toda la configuración (útil si editas config.js)
window.reloadConfig = function() {
    console.log('🔄 Recargando configuración...');
    location.reload();
};

// Exportar funciones útiles para la consola
console.log('🔧 Funciones disponibles desde consola:');
console.log('   - addYouTubeVideo(categoria, videoId, título)');
console.log('   - reloadConfig()');
// Mantener la posición correcta del carrusel al cambiar el tamaño de pantalla.
window.addEventListener('resize', () => {
    if (typeof carousels !== 'undefined') {
        Object.keys(carousels).forEach(category => updateCarousel(category));
    }
});

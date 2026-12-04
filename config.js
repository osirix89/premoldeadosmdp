// CONTENIDO DE LA GALERÍA
// Para sumar o quitar videos, editá manualMedia.
// Las fotografías se detectan automáticamente en images_1 (1.jpg a 11.jpg).
window.mediaConfig = {
  premoldeados: {
    folder: 'images_1',
    manualMedia: [
      { type: 'youtube', id: 'Sl0pLdG0ne4', title: 'Presentación de Premoldeados El Patagónico' },
      { type: 'youtube', id: 'L_xg5oaRqR8', title: 'Paredones premoldeados instalados' }
    ]
  },
  global: {
    transitionSpeed: 800,
    showMediaTypeIndicator: true,
    autoSlide: false,
    autoSlideInterval: 7000
  }
};

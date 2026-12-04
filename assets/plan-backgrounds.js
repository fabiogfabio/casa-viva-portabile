const casaVivaBackgrounds = (() => {
  const presets = {
    plain: {name:'Tinta unita', color:'#d4e4d7'},
    grid: {name:'Griglia salvia', color:'#d7e5d8', size:'24px 24px', css:'linear-gradient(#3f65412a 1px,transparent 1px),linear-gradient(90deg,#3f65412a 1px,transparent 1px)'},
    dots: {name:'Puntini blu', color:'#d9e8f4', size:'17px 17px', css:'radial-gradient(circle,#285b8770 1px,transparent 1.5px)'},
    checker: {name:'Scacchi terracotta', color:'#ebd4c7', size:'32px 32px', css:'conic-gradient(#984b3c23 25%,transparent 0 50%,#984b3c23 0 75%,transparent 0)'},
    stripes: {name:'Righe lavanda', color:'#e7dff5', size:'auto', css:'repeating-linear-gradient(45deg,transparent 0 9px,#63518420 9px 16px)'},
    linen: {name:'Texture lino', size:'176px'},
    oak: {name:'Texture rovere', size:'260px'},
    slate: {name:'Texture ardesia', size:'248px'},
    grass: {name:'Texture prato', size:'176px'}
  };
  const validImage = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;
  const validColor = /^#[0-9a-f]{6}$/i;

  function normalize(value) {
    if (!value || typeof value !== 'object') return undefined;
    const {preset,image,color,mode} = value;
    if (preset === 'custom') {
      if (typeof image !== 'string' || !validImage.test(image)) return undefined;
      return {preset,image,mode:mode === 'cover' ? 'cover' : 'tile'};
    }
    if (typeof preset !== 'string' || !Object.hasOwn(presets,preset)) return undefined;
    return {preset,...(presets[preset].color && typeof color === 'string' && validColor.test(color) ? {color} : {})};
  }

  function apply(element,value) {
    const background = normalize(value);
    element.toggleAttribute('data-plan-background',Boolean(background));
    const preset = background && presets[background.preset];
    const image = background?.image || casaVivaBackgroundTextures[background?.preset];
    const cover = background?.mode === 'cover';
    element.style.backgroundColor = background?.color || preset?.color || '';
    element.style.backgroundImage = image ? 'url("'+image+'")' : preset?.css || (preset ? 'none' : '');
    element.style.backgroundSize = cover ? 'cover' : preset?.size || (image ? '192px' : '');
    element.style.backgroundRepeat = cover ? 'no-repeat' : background ? 'repeat' : '';
    element.style.backgroundPosition = background ? 'center' : '';
  }

  return {presets,normalize,apply};
})();

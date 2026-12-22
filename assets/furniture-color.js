globalThis.casaVivaFurnitureColor = (() => {
  const valid = color => typeof color === 'string' && /^#[\da-f]{6}$/i.test(color);
  const luma = [.2126,.7152,.0722];

  function apply(image,color) {
    if (!valid(color)) {
      image.style.removeProperty('--furniture-color-filter');
      return;
    }
    const target = color.slice(1).match(/../g).map(channel => parseInt(channel,16)/255);
    const luminance = target.reduce((sum,channel,i) => sum+channel*luma[i],0);
    const contrast = .64+luminance*.46;
    const grayscale = luma.map(channel => channel*contrast);
    const values = [...target.flatMap(channel => [...grayscale,0,channel-contrast*.50]),0,0,0,1,0];
    const filter = '<svg xmlns="http://www.w3.org/2000/svg"><filter id="tint" color-interpolation-filters="sRGB">'+
      '<feColorMatrix type="matrix" values="'+values.join(' ')+'"/></filter></svg>';
    image.style.setProperty('--furniture-color-filter',
      'url("data:image/svg+xml,'+encodeURIComponent(filter)+'#tint")');
  }

  return {valid,apply};
})();

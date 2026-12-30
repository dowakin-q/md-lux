function fitMobileViewport(){
 const root=document.documentElement
 const view=window.visualViewport
 const layout=Math.min(innerWidth,root.clientWidth)
 const ratio=window.devicePixelRatio || 1
 const preview=innerWidth<=760 && outerWidth>innerWidth*1.5 && ratio<1 && ratio>=.75
 // Cover the last pixel when the scaled preview rounds its edges outwards.
 const frame=preview?Math.round(innerWidth*ratio)+1:innerWidth
 const visible=view && view.width>=layout*.85?view.width:layout
 const width=Math.min(layout,visible,frame)
 const value=innerWidth<=760?width+'px':''
 const inset=innerWidth<=760?Math.max(0,innerWidth-Math.min(frame,visible))+'px':'0px'
 root.style.setProperty('--doc-bottom',preview?Math.max(0,Math.ceil(innerHeight*(1-ratio))-1)+'px':'0px')
 if(root.style.getPropertyValue('--visible-width')===value&&root.style.getPropertyValue('--frame-inset')===inset)return
 root.style.setProperty('--visible-width',value)
 root.style.setProperty('--frame-inset',inset)
 root.toggleAttribute('data-preview-fit',preview)

}
window.visualViewport?.addEventListener('resize',fitMobileViewport)
window.addEventListener('resize',fitMobileViewport)
window.addEventListener('pageshow',fitMobileViewport)
window.addEventListener('focus',fitMobileViewport)
fitMobileViewport()

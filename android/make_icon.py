from PIL import Image,ImageDraw,ImageFont,ImageFilter
from pathlib import Path
p=Path(r"C:\Users\mithu\ClayverMobilePreviewTest\clayver-mobile-town-project-desks\dist\clayver-town-mobile.webp")
im=Image.open(p).convert("RGB")
# Miniature clay town and the gold path are from the approved mobile artwork.
crop=im.crop((130,620,770,1260)).resize((512,512),Image.Resampling.LANCZOS)
# Use a subdued cream medallion and clay-brown C; preserve the sculpture texture at the edges.
im=crop.convert("RGBA")
shadow=Image.new("RGBA",(512,512));d=ImageDraw.Draw(shadow);d.rounded_rectangle((101,111,424,434),radius=105,fill=(42,19,8,130))
im=Image.alpha_composite(im,shadow.filter(ImageFilter.GaussianBlur(14)))
badge=Image.new("RGBA",(512,512));d=ImageDraw.Draw(badge)
d.rounded_rectangle((94,90,418,414),radius=105,fill=(239,207,174,248),outline=(255,232,193,255),width=6)
im=Image.alpha_composite(im,badge)
d=ImageDraw.Draw(im);font=ImageFont.truetype(r"C:\Windows\Fonts\georgiab.ttf",244)
bbox=d.textbbox((0,0),"C",font=font);x=(512-(bbox[2]-bbox[0]))/2-bbox[0];y=(504-(bbox[3]-bbox[1]))/2-bbox[1]
d.text((x+3,y+5),"C",font=font,fill=(124,75,45,210));d.text((x,y),"C",font=font,fill=(81,44,29,255))
out=Path(r"C:\Users\mithu\ClayverAndroid\res\mipmap-xxxhdpi\ic_launcher.png")
im.convert("RGB").resize((192,192),Image.Resampling.LANCZOS).save(out)

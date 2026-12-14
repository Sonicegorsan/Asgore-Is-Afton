# Asgore == William Afton

[![Asgore and William Afton](Thumbnails/Same-Shit.jpg)](https://youtu.be/NPvBsDEtlac)

I thought this would be a quick shitpost. Sixteen hours later I had thirty seconds of video.

[Watch on YouTube](https://youtu.be/NPvBsDEtlac) · [83 images and their prompts](Generations/README.md) · [Pixel frames](Sprites/README.md) · [Thumbnails](Thumbnails/README.md)

Every top-level folder except `Assets` has its own README.

## Render

Use Node.js and FFmpeg with libx264. Both [source clips](Credits.md#source-clips) are included.

~~~sh
node Asgore.cjs
~~~

This writes `Asgore.mp4` at 1920 × 1080, 30 fps. Use `--opening`, `--fire` or `--ending` to render a short test.

[Credits](Credits.md) · [Visual references](References/README.md)

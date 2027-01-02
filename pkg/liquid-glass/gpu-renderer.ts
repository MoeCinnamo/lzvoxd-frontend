type GpuTexture = {
  createView: () => unknown
  destroy: () => void
}

type GpuDevice = {
  lost: Promise<{ reason: string; message: string }>
  queue: {
    copyExternalImageToTexture: (source: object, destination: object, size: number[]) => void
    submit: (commands: unknown[]) => void
    writeBuffer: (buffer: unknown, offset: number, data: Float32Array) => void
    writeTexture: (destination: object, data: Uint8Array, layout: object, size: number[]) => void
  }
  createBindGroup: (descriptor: object) => unknown
  createBindGroupLayout: (descriptor: object) => unknown
  createBuffer: (descriptor: object) => unknown
  createCommandEncoder: () => {
    beginRenderPass: (descriptor: object) => {
      setPipeline: (pipeline: unknown) => void
      setBindGroup: (index: number, bindGroup: unknown) => void
      draw: (vertexCount: number) => void
      end: () => void
    }
    finish: () => unknown
  }
  createPipelineLayout: (descriptor: object) => unknown
  createRenderPipeline: (descriptor: object) => unknown
  createRenderPipelineAsync?: (descriptor: object) => Promise<unknown>
  createSampler: (descriptor: object) => unknown
  createShaderModule: (descriptor: object) => unknown
  createTexture: (descriptor: object) => GpuTexture
}

export type LiquidGpuDevice = {
  device: GpuDevice
  format: string
}

export type LiquidGpuFrame = {
  mode: 'glass' | 'gather' | 'sweep' | 'wave' | 'copy'
  width: number
  height: number
  center?: { x: number; y: number }
  half?: { x: number; y: number }
  radius?: number
  strength?: number
  progress?: number
  time?: number
  blur?: number
  direction?: { x: number; y: number }
  tint?: [number, number, number]
  source?: CanvasImageSource
  rect?: { left: number; top: number; width: number; height: number }
}

export type LiquidGpuSurface = {
  canvas: HTMLCanvasElement
  render: (frame: LiquidGpuFrame) => boolean
  dispose: () => void
}

const TEXTURE_BINDING = 4
const TEXTURE_COPY_DST = 2
const TEXTURE_RENDER_ATTACHMENT = 16
const BUFFER_COPY_DST = 8
const UNIFORM = 64
const MODES = { glass: 0, gather: 1, sweep: 2, wave: 3, copy: 4 } as const

const WGSL = `
struct Params {
  a: vec4<f32>,
  b: vec4<f32>,
  c: vec4<f32>,
  d: vec4<f32>,
  e: vec4<f32>,
}
@group(0) @binding(0) var image: texture_2d<f32>;
@group(0) @binding(1) var imageSampler: sampler;
@group(0) @binding(2) var<uniform> params: Params;

@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4<f32> {
  let points = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(-1.0, 1.0),
    vec2<f32>(-1.0, 1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0)
  );
  return vec4<f32>(points[index], 0.0, 1.0);
}

fn roundedBox(p: vec2<f32>, halfSize: vec2<f32>, radius: f32) -> f32 {
  let q = abs(p) - (halfSize - vec2<f32>(radius));
  return length(max(q, vec2<f32>(0.0))) + min(max(q.x, q.y), 0.0) - radius;
}

@fragment
fn fragmentMain(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
  let size = max(params.a.xy, vec2<f32>(1.0));
  let point = position.xy;
  let uv = clamp(point / size, vec2<f32>(0.001), vec2<f32>(0.999));
  let mode = params.c.z;
  var sampleUv = uv;
  var alpha = 0.0;
  var color = params.d.rgb;

  if (mode > 3.5) {
    return textureSample(image, imageSampler, uv);
  } else if (mode < 0.5) {
    let halfSize = max(params.b.xy, vec2<f32>(0.5));
    let radius = clamp(params.b.z, 0.0, min(halfSize.x, halfSize.y));
    let sdf = roundedBox(point - params.a.zw, halfSize, radius);
    let cover = 1.0 - smoothstep(-1.4, 1.4, sdf);
    let edge = exp(-abs(sdf) * 0.8);
    let normal = normalize((point - params.a.zw) / max(halfSize, vec2<f32>(1.0)));
    sampleUv = clamp(uv + normal * edge * params.e.z / size, vec2<f32>(0.001), vec2<f32>(0.999));
    let backdrop = textureSample(image, imageSampler, sampleUv).rgb;
    let topLight = exp(-pow((point.y - (params.a.w - halfSize.y * 0.52)) / max(halfSize.y * 0.34, 1.0), 2.0));
    let rimLight = edge * (0.42 + 0.58 * max(-normal.y, 0.0));
    let strength = clamp(params.b.w, 0.0, 1.0);
    color = mix(backdrop, params.d.rgb, 0.18 + 0.22 * strength) + vec3<f32>(topLight * 0.16 + rimLight * 0.12);
    alpha = cover * clamp(params.d.a + rimLight * 0.35, 0.12, 0.72);
  } else if (mode < 1.5) {
    let delta = point - params.a.zw;
    let distance = length(delta);
    let reach = max(length(size) * 0.72, 1.0);
    let falloff = exp(-distance / reach);
    let pull = params.c.y * falloff * 0.035;
    sampleUv = clamp(uv + delta / max(distance, 1.0) * pull, vec2<f32>(0.001), vec2<f32>(0.999));
    let ring = exp(-pow((distance / max(reach, 1.0) - params.c.y * 0.78) * 14.0, 2.0));
    alpha = clamp((pull * 11.0 + ring * 0.28) * params.e.w, 0.0, 0.58);
    color = textureSample(image, imageSampler, sampleUv).rgb + params.d.rgb * ring * 0.2;
  } else if (mode < 2.5) {
    let direction = normalize(params.e.xy);
    let along = dot(point - params.a.zw, direction);
    let distance = abs(along - params.c.y * max(size.x, size.y) * 1.5);
    let width = max(params.b.z, 10.0);
    let crest = exp(-pow(distance / width, 2.0));
    let wake = exp(-max(along - params.c.y * max(size.x, size.y) * 1.5, 0.0) / max(width * 3.0, 1.0));
    alpha = clamp((crest * 0.42 + wake * 0.12) * params.e.w, 0.0, 0.68);
    color = mix(params.d.rgb, vec3<f32>(0.92, 0.97, 1.0), crest * 0.62);
  } else {
    let distance = length(point - params.a.zw);
    let front = params.c.y * max(size.x, size.y) * 1.55;
    let crest = exp(-pow((distance - front) / max(params.b.z, 12.0), 2.0));
    let falloff = exp(-distance / max(length(size) * 0.8, 1.0));
    let radial = normalize(point - params.a.zw);
    sampleUv = clamp(uv + radial * crest * params.e.z / size, vec2<f32>(0.001), vec2<f32>(0.999));
    alpha = clamp((crest * 0.34 + falloff * params.c.y * 0.08) * params.e.w, 0.0, 0.58);
    color = mix(textureSample(image, imageSampler, sampleUv).rgb, params.d.rgb, crest * 0.28);
  }

  return vec4<f32>(color * alpha, alpha);
}
`

type LiquidGpuPipeline = {
  layout: unknown
  pipeline: unknown
  sampler: unknown
}

const pipelineCache = new WeakMap<GpuDevice, Map<string, Promise<LiquidGpuPipeline>>>()

function liquidGpu_Pipeline(device: GpuDevice, format: string): Promise<LiquidGpuPipeline> {
  let formats = pipelineCache.get(device)
  if (!formats) {
    formats = new Map()
    pipelineCache.set(device, formats)
  }
  const cached = formats.get(format)
  if (cached) return cached

  const pending = Promise.resolve().then(async () => {
    const shader = device.createShaderModule({ code: WGSL })
    const layout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: 2, texture: { sampleType: 'float', viewDimension: '2d' } },
        { binding: 1, visibility: 2, sampler: { type: 'filtering' } },
        { binding: 2, visibility: 2, buffer: { type: 'uniform' } },
      ],
    })
    const descriptor = {
      layout: device.createPipelineLayout({ bindGroupLayouts: [layout] }),
      vertex: { module: shader, entryPoint: 'vertexMain' },
      fragment: {
        module: shader,
        entryPoint: 'fragmentMain',
        targets: [{
          format,
          blend: {
            color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
            alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          },
        }],
      },
      primitive: { topology: 'triangle-list' },
    }
    const pipeline = device.createRenderPipelineAsync
      ? await device.createRenderPipelineAsync(descriptor)
      : device.createRenderPipeline(descriptor)
    const sampler = device.createSampler({
      magFilter: 'linear',
      minFilter: 'linear',
      addressModeU: 'clamp-to-edge',
      addressModeV: 'clamp-to-edge',
    })
    return { layout, pipeline, sampler }
  }).catch((error) => {
    formats?.delete(format)
    throw error
  })
  formats.set(format, pending)
  return pending
}

let devicePromise: Promise<LiquidGpuDevice | null> | undefined
let deviceState: 'idle' | 'pending' | 'ready' | 'failed' | 'lost' = 'idle'
let resolvedDevice: LiquidGpuDevice | null = null

/** Requests a shared WebGPU device without blocking the first paint. */
export function liquidGpu_Device(): Promise<LiquidGpuDevice | null> {
  if (devicePromise) return devicePromise
  deviceState = 'pending'
  devicePromise = (async () => {
    const gpu = (navigator as Navigator & { gpu?: { requestAdapter: (options?: object) => Promise<{ requestDevice: () => Promise<GpuDevice> } | null>; getPreferredCanvasFormat: () => string } }).gpu
    if (!gpu) {
      deviceState = 'failed'
      return null
    }
    try {
      const adapter = await gpu.requestAdapter()
      if (!adapter) {
        deviceState = 'failed'
        return null
      }
      const device = await adapter.requestDevice()
      const result = { device, format: gpu.getPreferredCanvasFormat() }
      resolvedDevice = result
      deviceState = 'ready'
      void device.lost.then((info) => {
        deviceState = 'lost'
        resolvedDevice = null
        console.warn(`[WARN] WebGPU device lost (${info.reason}: ${info.message})`)
        if (devicePromise) devicePromise = undefined
      })
      return result
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      console.warn(`[WARN] WebGPU initialization failed (${message})`)
      deviceState = 'failed'
      devicePromise = undefined
      return null
    }
  })()
  return devicePromise
}

/** Returns the current WebGPU initialization state for synchronous animation entry points. */
export function liquidGpu_State() {
  return { state: deviceState, device: resolvedDevice }
}

/** Creates a transparent WebGPU canvas layered over a Liquid Glass canvas. */
export async function liquidGpu_CreateSurface(target: HTMLCanvasElement, gpu: LiquidGpuDevice): Promise<LiquidGpuSurface | null> {
  if (!target.parentElement) return null
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.setAttribute('data-glass-gpu', '')
  canvas.className = target.className
  canvas.style.cssText = target.style.cssText
  canvas.style.pointerEvents = 'none'
  target.insertAdjacentElement('afterend', canvas)

  try {
    const context = canvas.getContext('webgpu') as {
      configure: (options: object) => void
      getCurrentTexture: () => { createView: () => unknown }
    } | null
    if (!context) {
      canvas.remove()
      return null
    }
    context.configure({ device: gpu.device, format: gpu.format, alphaMode: 'premultiplied' })

    const { layout, pipeline, sampler } = await liquidGpu_Pipeline(gpu.device, gpu.format)
    const uniform = gpu.device.createBuffer({ size: 80, usage: UNIFORM | BUFFER_COPY_DST })
    let image: GpuTexture | null = null
    let imageSize = ''
    let bindGroup: unknown
    let disposed = false
    let warned = false

    const makeImage = (width: number, height: number) => {
      image?.destroy()
      image = gpu.device.createTexture({
        size: [width, height],
        format: 'rgba8unorm',
        usage: TEXTURE_BINDING | TEXTURE_COPY_DST | TEXTURE_RENDER_ATTACHMENT,
      })
      imageSize = `${width}x${height}`
      bindGroup = gpu.device.createBindGroup({
        layout,
        entries: [
          { binding: 0, resource: image.createView() },
          { binding: 1, resource: sampler },
          { binding: 2, resource: { buffer: uniform } },
        ],
      })
    }

    const surface: LiquidGpuSurface = {
      canvas,
      render(frame) {
        if (disposed) return false
        try {
          const rect = frame.rect
          if (rect) {
            canvas.style.position = 'absolute'
            canvas.style.left = `${rect.left}px`
            canvas.style.top = `${rect.top}px`
            canvas.style.width = `${rect.width}px`
            canvas.style.height = `${rect.height}px`
          }
          const dpr = Math.min(window.devicePixelRatio || 1, 2)
          const width = Math.max(1, Math.round(frame.width * dpr))
          const height = Math.max(1, Math.round(frame.height * dpr))
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width
            canvas.height = height
            context.configure({ device: gpu.device, format: gpu.format, alphaMode: 'premultiplied' })
          }
          const sourceWidth = frame.source ? ((frame.source as HTMLCanvasElement).width || frame.width) : 1
          const sourceHeight = frame.source ? ((frame.source as HTMLCanvasElement).height || frame.height) : 1
          if (!image || imageSize !== `${sourceWidth}x${sourceHeight}`) makeImage(sourceWidth, sourceHeight)
          if (frame.source) {
            gpu.device.queue.copyExternalImageToTexture(
              { source: frame.source },
              { texture: image, premultipliedAlpha: frame.mode === 'copy' },
              [sourceWidth, sourceHeight],
            )
          } else {
            gpu.device.queue.writeTexture({ texture: image }, new Uint8Array([0, 0, 0, 0]), { bytesPerRow: 4 }, [1, 1])
          }
          const params = new Float32Array(20)
          params.set([width, height, (frame.center?.x ?? frame.width / 2) * dpr, (frame.center?.y ?? frame.height / 2) * dpr], 0)
          params.set([(frame.half?.x ?? frame.width / 2) * dpr, (frame.half?.y ?? frame.height / 2) * dpr, (frame.radius ?? 24) * dpr, frame.strength ?? 0.7], 4)
          params.set([frame.time ?? performance.now() / 1000, frame.progress ?? 0, MODES[frame.mode], (frame.blur ?? 0) * dpr], 8)
          params.set([...(frame.tint ?? [0.78, 0.88, 1]), frame.mode === 'glass' ? 0.28 : 0.65], 12)
          params.set([(frame.direction?.x ?? 0), (frame.direction?.y ?? 1), 24 * dpr, frame.strength ?? 1], 16)
          gpu.device.queue.writeBuffer(uniform, 0, params)
          const encoder = gpu.device.createCommandEncoder()
          const pass = encoder.beginRenderPass({ colorAttachments: [{ view: context.getCurrentTexture().createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }] })
          pass.setPipeline(pipeline)
          pass.setBindGroup(0, bindGroup)
          pass.draw(6)
          pass.end()
          gpu.device.queue.submit([encoder.finish()])
          return true
        } catch (error) {
          if (!warned) {
            warned = true
            const message = error instanceof Error ? error.message : String(error)
            console.warn(`[WARN] WebGPU glass draw failed (${message})`)
          }
          return false
        }
      },
      dispose() {
        disposed = true
        image?.destroy()
        canvas.remove()
      },
    }
    return surface
  } catch (error) {
    canvas.remove()
    const message = error instanceof Error ? error.message : String(error)
    console.warn(`[WARN] WebGPU glass pipeline failed (${message})`)
    return null
  }
}

type LiquidGpuMirrorStyle = {
  source: HTMLCanvasElement
  opacity: string
  priority: string
  attributes: Map<LiquidGpuMirrorAttribute, string | null>
}

const LIQUID_GPU_MIRROR_ATTRIBUTES = ['data-glass-skip', 'data-glass-gather', 'data-sweep-band'] as const
type LiquidGpuMirrorAttribute = (typeof LIQUID_GPU_MIRROR_ATTRIBUTES)[number]

const mirrorStyles = new WeakMap<LiquidGpuSurface, LiquidGpuMirrorStyle>()

/** Mirrors a reference-rendered canvas through WebGPU without changing its pixels. */
export function liquidGpu_Mirror(surface: LiquidGpuSurface, source: HTMLCanvasElement): boolean {
  let saved = mirrorStyles.get(surface)
  if (!saved || saved.source !== source) {
    saved = {
      source,
      opacity: source.style.getPropertyValue('opacity'),
      priority: source.style.getPropertyPriority('opacity'),
      attributes: new Map(LIQUID_GPU_MIRROR_ATTRIBUTES.map((name) => [name, source.getAttribute(name)])),
    }
    mirrorStyles.set(surface, saved)
  }

  surface.canvas.className = source.className
  surface.canvas.style.cssText = source.style.cssText
  for (const name of LIQUID_GPU_MIRROR_ATTRIBUTES) {
    const value = saved.attributes.get(name)
    if (value == null) surface.canvas.removeAttribute(name)
    else {
      surface.canvas.setAttribute(name, value)
      if (name !== 'data-glass-skip') source.removeAttribute(name)
    }
  }
  if (saved.opacity) surface.canvas.style.setProperty('opacity', saved.opacity, saved.priority)
  else surface.canvas.style.removeProperty('opacity')
  surface.canvas.style.pointerEvents = 'none'

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const copied = surface.render({
    mode: 'copy',
    width: Math.max(1, source.width / dpr),
    height: Math.max(1, source.height / dpr),
    source,
  })
  if (copied) source.style.setProperty('opacity', '0', 'important')
  else liquidGpu_ReleaseMirror(surface, source)
  return copied
}

/** Restores a mirrored canvas before its WebGPU surface is removed. */
export function liquidGpu_ReleaseMirror(surface: LiquidGpuSurface, source: HTMLCanvasElement) {
  const saved = mirrorStyles.get(surface)
  if (!saved || saved.source !== source) return
  if (saved.opacity) source.style.setProperty('opacity', saved.opacity, saved.priority)
  else source.style.removeProperty('opacity')
  for (const [name, value] of saved.attributes) {
    if (value == null) source.removeAttribute(name)
    else source.setAttribute(name, value)
  }
  mirrorStyles.delete(surface)
}

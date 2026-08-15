import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { image, mediaType = 'image/jpeg' } = await req.json()
  if (!image || typeof image !== 'string') {
    return NextResponse.json({ error: 'Imagen requerida' }, { status: 400 })
  }

  const base64 = image.startsWith('data:') ? image.split(',')[1] : image

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 2048,
      tools: [{
        name: 'extract_receipt',
        description: 'Extrae y categoriza los ítems de un ticket de supermercado argentino',
        input_schema: {
          type: 'object' as const,
          properties: {
            comercio: { type: 'string', description: 'Nombre del supermercado o comercio' },
            fecha: { type: 'string', description: 'Fecha de compra YYYY-MM-DD' },
            total: { type: 'number', description: 'Total del ticket en pesos' },
            items: {
              type: 'array',
              description: 'Lista de productos del ticket',
              items: {
                type: 'object',
                properties: {
                  descripcion: { type: 'string', description: 'Nombre del producto' },
                  cantidad: { type: 'number', description: 'Cantidad' },
                  precio_unitario: { type: 'number', description: 'Precio por unidad en pesos' },
                  categoria: {
                    type: 'string',
                    enum: ['Almacén', 'Frutas y verduras', 'Carnicería/Fiambrería', 'Lácteos', 'Panadería', 'Bebidas', 'Limpieza', 'Perfumería', 'Otros'],
                    description: 'Categoría del producto'
                  }
                },
                required: ['descripcion', 'cantidad', 'precio_unitario', 'categoria']
              }
            }
          },
          required: ['comercio', 'fecha', 'total', 'items']
        }
      }],
      tool_choice: { type: 'tool', name: 'extract_receipt' },
      messages: [{
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/webp',
              data: base64
            }
          },
          {
            type: 'text',
            text: `Extraé y categorizá todos los ítems de este ticket de supermercado argentino.
Hoy es ${new Date().toISOString().slice(0, 10)}.
Si no podés leer algún dato, estimá razonablemente o dejá el string vacío.
Categorizá cada producto según las categorías disponibles.`
          }
        ]
      }]
    })

    const toolUse = response.content.find(c => c.type === 'tool_use')
    if (!toolUse || toolUse.type !== 'tool_use') {
      return NextResponse.json({ error: 'No se pudo leer el ticket' }, { status: 422 })
    }

    return NextResponse.json({ result: toolUse.input })
  } catch (err) {
    console.error('parse-receipt error:', err)
    return NextResponse.json({ error: 'Error al procesar la imagen' }, { status: 500 })
  }
}

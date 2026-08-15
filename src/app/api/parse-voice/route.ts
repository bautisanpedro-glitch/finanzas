import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const CATEGORIES = [
  'Vivienda', 'Alimentación', 'Transporte', 'Entretenimiento',
  'Salud', 'Restaurantes', 'Indumentaria', 'Educación', 'Mascotas', 'Tecnología', 'Otros'
]

export async function POST(req: NextRequest) {
  const { text } = await req.json()
  if (!text || typeof text !== 'string') {
    return NextResponse.json({ error: 'Texto requerido' }, { status: 400 })
  }

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 512,
      tools: [{
        name: 'extract_expense',
        description: 'Extrae los datos del gasto de un texto en español rioplatense',
        input_schema: {
          type: 'object' as const,
          properties: {
            monto: {
              type: 'number',
              description: 'Monto en pesos argentinos (número sin símbolo ni puntos de miles)'
            },
            categoria: {
              type: 'string',
              description: `Categoría del gasto. Debe ser una de: ${CATEGORIES.join(', ')}`
            },
            comercio: {
              type: 'string',
              description: 'Nombre del comercio o lugar donde se realizó el gasto'
            },
            fecha: {
              type: 'string',
              description: 'Fecha del gasto en formato YYYY-MM-DD. Si no se menciona, usar la fecha actual.'
            },
            medio_de_pago: {
              type: 'string',
              enum: ['efectivo', 'debito', 'credito', 'transferencia', 'otro'],
              description: 'Medio de pago usado'
            },
            nota: {
              type: 'string',
              description: 'Nota o detalle adicional del gasto'
            }
          },
          required: ['monto', 'categoria']
        }
      }],
      tool_choice: { type: 'tool', name: 'extract_expense' },
      messages: [{
        role: 'user',
        content: `Hoy es ${new Date().toISOString().slice(0, 10)}. Extraé los datos de este gasto: "${text}"`
      }]
    })

    const toolUse = response.content.find(c => c.type === 'tool_use')
    if (!toolUse || toolUse.type !== 'tool_use') {
      return NextResponse.json({ error: 'No se pudo interpretar el gasto' }, { status: 422 })
    }

    return NextResponse.json({ result: toolUse.input })
  } catch (err) {
    console.error('parse-voice error:', err)
    return NextResponse.json({ error: 'Error al procesar el texto' }, { status: 500 })
  }
}

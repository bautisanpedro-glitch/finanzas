import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI, SchemaType, FunctionCallingMode } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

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
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      tools: [{
        functionDeclarations: [{
          name: 'extract_expense',
          description: 'Extrae los datos del gasto de un texto en español rioplatense',
          parameters: {
            type: SchemaType.OBJECT,
            properties: {
              monto: {
                type: SchemaType.NUMBER,
                description: 'Monto en pesos argentinos (número sin símbolo ni puntos de miles)'
              },
              categoria: {
                type: SchemaType.STRING,
                description: `Categoría del gasto. Una de: ${CATEGORIES.join(', ')}`
              },
              comercio: {
                type: SchemaType.STRING,
                description: 'Nombre del comercio o lugar donde se realizó el gasto'
              },
              fecha: {
                type: SchemaType.STRING,
                description: 'Fecha del gasto en formato YYYY-MM-DD. Si no se menciona, usar la fecha actual.'
              },
              medio_de_pago: {
                type: SchemaType.STRING,
                description: 'Medio de pago: efectivo, debito, credito, transferencia u otro'
              },
              nota: {
                type: SchemaType.STRING,
                description: 'Nota o detalle adicional del gasto'
              }
            },
            required: ['monto', 'categoria']
          }
        }]
      }],
      toolConfig: {
        functionCallingConfig: { mode: FunctionCallingMode.ANY, allowedFunctionNames: ['extract_expense'] }
      }
    })

    const result = await model.generateContent(
      `Hoy es ${new Date().toISOString().slice(0, 10)}. Extraé los datos de este gasto: "${text}"`
    )

    const functionCall = result.response.functionCalls()?.[0]
    if (!functionCall) {
      return NextResponse.json({ error: 'No se pudo interpretar el gasto' }, { status: 422 })
    }

    return NextResponse.json({ result: functionCall.args })
  } catch (err) {
    console.error('parse-voice error:', err)
    return NextResponse.json({ error: 'Error al procesar el texto' }, { status: 500 })
  }
}

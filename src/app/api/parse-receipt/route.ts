import { NextRequest, NextResponse } from 'next/server'
import { GoogleGenerativeAI, SchemaType, FunctionCallingMode } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function POST(req: NextRequest) {
  const { image, mediaType = 'image/jpeg' } = await req.json()
  if (!image || typeof image !== 'string') {
    return NextResponse.json({ error: 'Imagen requerida' }, { status: 400 })
  }

  const base64 = image.startsWith('data:') ? image.split(',')[1] : image

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      tools: [{
        functionDeclarations: [{
          name: 'extract_receipt',
          description: 'Extrae y categoriza los ítems de un ticket de supermercado argentino',
          parameters: {
            type: SchemaType.OBJECT,
            properties: {
              comercio: { type: SchemaType.STRING, description: 'Nombre del supermercado o comercio' },
              fecha: { type: SchemaType.STRING, description: 'Fecha de compra YYYY-MM-DD' },
              total: { type: SchemaType.NUMBER, description: 'Total del ticket en pesos' },
              items: {
                type: SchemaType.ARRAY,
                description: 'Lista de productos del ticket',
                items: {
                  type: SchemaType.OBJECT,
                  properties: {
                    descripcion: { type: SchemaType.STRING, description: 'Nombre del producto' },
                    cantidad: { type: SchemaType.NUMBER, description: 'Cantidad' },
                    precio_unitario: { type: SchemaType.NUMBER, description: 'Precio por unidad en pesos' },
                    categoria: {
                      type: SchemaType.STRING,
                      description: 'Una de: Almacén, Frutas y verduras, Carnicería/Fiambrería, Lácteos, Panadería, Bebidas, Limpieza, Perfumería, Otros'
                    }
                  },
                  required: ['descripcion', 'cantidad', 'precio_unitario', 'categoria']
                }
              }
            },
            required: ['comercio', 'fecha', 'total', 'items']
          }
        }]
      }],
      toolConfig: {
        functionCallingConfig: { mode: FunctionCallingMode.ANY, allowedFunctionNames: ['extract_receipt'] }
      }
    })

    const result = await model.generateContent([
      {
        inlineData: {
          data: base64,
          mimeType: mediaType as 'image/jpeg' | 'image/png' | 'image/webp'
        }
      },
      `Extraé y categorizá todos los ítems de este ticket de supermercado argentino.
Hoy es ${new Date().toISOString().slice(0, 10)}.
Si no podés leer algún dato, estimá razonablemente o dejá el string vacío.`
    ])

    const functionCall = result.response.functionCalls()?.[0]
    if (!functionCall) {
      return NextResponse.json({ error: 'No se pudo leer el ticket' }, { status: 422 })
    }

    return NextResponse.json({ result: functionCall.args })
  } catch (err) {
    console.error('parse-receipt error:', err)
    return NextResponse.json({ error: 'Error al procesar la imagen' }, { status: 500 })
  }
}

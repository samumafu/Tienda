"use client"
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/productos')
  }, [router])
  return (
    <div className="max-w-2xl mx-auto p-8">
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">Redirigiendo a Productos...</span>
      </div>
    </div>
  )
}
import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      background: '#f3f4f6'
    }}>
      <SignUp 
        redirectUrl="/"
        appearance={{
          elements: {
            rootBox: {
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              borderRadius: '8px'
            }
          }
        }}
      />
    </div>
  )
}
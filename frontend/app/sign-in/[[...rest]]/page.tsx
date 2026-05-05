import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      minHeight: '100vh',
      background: '#f3f4f6'
    }}>
      <SignIn 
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
import { useRef, useState } from 'react'
import type { ConnectionInfo, Credentials } from '../../domain/api.ts'

interface Props {
  defaults: ConnectionInfo
  discovered: boolean
  onConnect: (credentials: Credentials) => void
}

export function ConnectionForm({ defaults, discovered, onConnect }: Props) {
  const [url, setUrl] = useState(defaults.url)
  const token = useRef<HTMLInputElement>(null)
  const canUseSaved = defaults.hasToken && url.trim().replace(/\/+$/, '') === defaults.url
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!token.current) return
        const manual = token.current.value
        token.current.value = ''
        onConnect({ url, token: manual })
      }}
    >
      <strong>Home Assistant</strong>
      <input
        aria-label="URL de Home Assistant"
        name="url"
        type="url"
        value={url}
        onChange={(event) => setUrl(event.target.value)}
        required
      />
      <input
        ref={token}
        aria-label="Token"
        name="token"
        type="password"
        autoComplete="off"
        placeholder={canUseSaved ? 'Token configurado · opcional' : 'Token de acceso'}
        required={!canUseSaved}
      />
      <button className="primary">{discovered ? 'Redescubrir' : 'Descubrir'}</button>
    </form>
  )
}

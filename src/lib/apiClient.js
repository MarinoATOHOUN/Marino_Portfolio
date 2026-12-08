import axios from 'axios'
import i18n from '@/i18n'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Accept-Language': i18n.language,
  },
})

apiClient.interceptors.request.use((config) => {
  config.headers = config.headers || {}
  config.headers['Accept-Language'] = i18n.language
  return config
})

i18n.on('languageChanged', (language) => {
  apiClient.defaults.headers.common['Accept-Language'] = language
  apiClient.defaults.headers['Accept-Language'] = language
})

export default apiClient

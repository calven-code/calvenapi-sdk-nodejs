/** Copyright 2023 Calven Pty Ltd

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, 
provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED “AS IS” AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE 
INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY 
SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, 
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION 
WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

*/

import { AxiosInstance, InternalAxiosRequestConfig } from 'axios'
import { BaseClient } from './baseClient'
import {
  CalvenApiTokenResponse,
  CalvenClientConfig,
  CalvenTimeOffRequest,
  CalvenTimeOffResponse,
} from '../types'
import { AuthClient } from './auth-client'

// Get a new token a minute early, so the old one can't expire on its way to the server.
const TOKEN_EXPIRY_MARGIN_MS = 60 * 1000

export class BaseAuthenticatedClient<T, R> extends BaseClient<T, R> {
  axios: AxiosInstance

  private token?: CalvenApiTokenResponse

  constructor(
    private readonly apiKey: string,
    private readonly secret: string,
    config: CalvenClientConfig,
    path: string,
    correlationId?: string
  ) {
    super(config, path, correlationId)
    this.axios.interceptors.request.use((c) => this.intercept(c))
  }

  async intercept(
    config: InternalAxiosRequestConfig
  ): Promise<InternalAxiosRequestConfig> {
    if (!this.token || this.isExpired(this.token)) {
      const authClient = new AuthClient(
        this.apiKey,
        this.secret,
        this.config,
        this.correlationId
      )

      this.token = await authClient.getToken()
    }
    if (this.correlationId) {
      config.headers.correlationId = this.correlationId
    }

    return {
      ...config,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-expect-error
      headers: {
        Authorization: `Bearer ${this.token.token}`,
        'content-type': 'application/json',
        ...config.headers,
      },
    }
  }

  private isExpired(token: CalvenApiTokenResponse): boolean {
    // Calven sends the expiry in seconds, but Date.now() is in milliseconds.
    const expiresAt = token.expiration * 1000

    return expiresAt - TOKEN_EXPIRY_MARGIN_MS <= Date.now()
  }
}

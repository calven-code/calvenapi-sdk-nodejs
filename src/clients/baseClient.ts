/** Copyright 2023 Calven Pty Ltd

Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, 
provided that the above copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED “AS IS” AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE 
INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY 
SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, 
WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION 
WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

*/

import { ServiceError } from '../exception'
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios'
import {
  CALVEN_API_BASE,
  CalvenClientConfig,
  DEFAULT_CALVEN_CLIENT_CONFIG,
} from '../types'

export class BaseClient<T, R> {
  axios: AxiosInstance

  constructor(
    public readonly config: CalvenClientConfig,
    public readonly path: string,
    public readonly correlationId?: string
  ) {
    const baseUrl = config.baseUrl ?? CALVEN_API_BASE
    const region = config.region ?? DEFAULT_CALVEN_CLIENT_CONFIG.region

    try {
      // Without a trailing slash, URL drops the last part of the base path.
      const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
      const url = new URL(path, base).toString()

      this.axios = axios.create({
        baseURL: url,
        headers: {
          'x-calven-region': region,
          ...(correlationId && { correlationId }),
        },
      })
    } catch (e) {
      throw new ServiceError(
        500,
        `Unable to construct ${this.constructor.name} with baseUrl '${baseUrl}' and path '${path}'`,
        'Invalid service URL',
        e
      )
    }
  }

  async post(entity: Partial<T>, config?: AxiosRequestConfig): Promise<R> {
    const res = await this.axios.post('/', entity, config)

    return res.data as R
  }
}

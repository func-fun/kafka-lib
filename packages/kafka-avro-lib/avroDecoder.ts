import type { DecodeOptions, SchemaRegistry } from '@kafkajs/confluent-schema-registry';

export class AvroDecoder {
  private schemaRegistry: SchemaRegistry;

  constructor(schemaRegistry: SchemaRegistry) {
    this.schemaRegistry = schemaRegistry;
  }

  private decode(encoded: string, options?: DecodeOptions) {
    const buffer = Buffer.from(encoded, 'base64');
    return options ? this.schemaRegistry.decode(buffer, options) : this.schemaRegistry.decode(buffer);
  }

  public async decodeMessage(
    encodedKey: string,
    encodedPayload: string | null | undefined,
    options: { key?: DecodeOptions; payload?: DecodeOptions } = {}
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): Promise<any[]> {
    return Promise.all([
      this.decode(encodedKey, options.key),
      encodedPayload == null ? null : this.decode(encodedPayload, options.payload),
    ]);
  }
}

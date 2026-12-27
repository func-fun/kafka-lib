import { jest } from '@jest/globals';

import { DecodeOptions, SchemaRegistry, SchemaType } from '@kafkajs/confluent-schema-registry';
import { AvroDecoder } from '..';

describe('AvroDecoder', () => {
  let avroDecoder: AvroDecoder;
  let schemaRegistry: SchemaRegistry;

  beforeEach(() => {
    schemaRegistry = new SchemaRegistry({ host: 'localhost' });
    avroDecoder = new AvroDecoder(schemaRegistry);
  });

  describe('decodeMessage', () => {
    const payloadOptions: DecodeOptions = {
      [SchemaType.AVRO]: { readerSchema: { type: 'record', name: 'Payload', fields: [] } },
    };
    const keyOptions: DecodeOptions = {
      [SchemaType.AVRO]: { readerSchema: { type: 'record', name: 'Key', fields: [] } },
    };

    it('applies a payload reader schema without changing key decoding', async () => {
      const decode = jest.spyOn(schemaRegistry, 'decode').mockResolvedValue({});
      await avroDecoder.decodeMessage('encodedKey', 'encodedPayload', { payload: payloadOptions });

      expect(decode).toHaveBeenNthCalledWith(1, Buffer.from('encodedKey', 'base64'));
      expect(decode).toHaveBeenNthCalledWith(2, Buffer.from('encodedPayload', 'base64'), payloadOptions);
    });

    it('applies the key reader schema and skips the payload for tombstones', async () => {
      const decode = jest.spyOn(schemaRegistry, 'decode').mockResolvedValue({ id: 1 });
      const result = await avroDecoder.decodeMessage('encodedKey', null, { key: keyOptions, payload: payloadOptions });

      expect(decode).toHaveBeenCalledTimes(1);
      expect(decode).toHaveBeenCalledWith(Buffer.from('encodedKey', 'base64'), keyOptions);
      expect(result).toEqual([{ id: 1 }, null]);
    });

    it('should decode key and payload when both are provided', async () => {
      // Mock the schemaRegistry.decode method
      const mockDecode = jest.spyOn(schemaRegistry, 'decode');
      const encodedKey = 'encodedKey';
      const encodedPayload = 'encodedPayload';

      // Mock the decode calls
      const decodedKey = { key: 'decodedKey' };
      const decodedPayload = { payload: 'decodedPayload' };
      mockDecode.mockResolvedValueOnce(decodedKey).mockResolvedValueOnce(decodedPayload);

      // Call the decodeMessage method
      const result = await avroDecoder.decodeMessage(encodedKey, encodedPayload);

      // Assertions
      expect(mockDecode).toHaveBeenCalledTimes(2);
      expect(mockDecode).toHaveBeenCalledWith(Buffer.from(encodedKey, 'base64'));
      expect(mockDecode).toHaveBeenCalledWith(Buffer.from(encodedPayload, 'base64'));
      expect(result).toEqual([decodedKey, decodedPayload]);
    });

    it('should decode key and return null payload when only key is provided', async () => {
      // Mock the schemaRegistry.decode method
      const mockDecode = jest.spyOn(schemaRegistry, 'decode');
      const encodedKey = 'encodedKey';
      const encodedPayload = null;

      // Mock the decode call for the key
      const decodedKey = { key: 'decodedKey' };
      mockDecode.mockResolvedValueOnce(decodedKey);

      // Call the decodeMessage method
      const result = await avroDecoder.decodeMessage(encodedKey, encodedPayload);

      // Assertions
      expect(mockDecode).toHaveBeenCalledTimes(1);
      expect(mockDecode).toHaveBeenCalledWith(Buffer.from(encodedKey, 'base64'));
      expect(result).toEqual([decodedKey, null]);
    });

    it('should decode key and return null payload when payload is undefined', async () => {
      // Mock the schemaRegistry.decode method
      const mockDecode = jest.spyOn(schemaRegistry, 'decode');
      const encodedKey = 'encodedKey';
      const encodedPayload = undefined;

      // Mock the decode call for the key
      const decodedKey = { key: 'decodedKey' };
      mockDecode.mockResolvedValueOnce(decodedKey);

      // Call the decodeMessage method
      const result = await avroDecoder.decodeMessage(encodedKey, encodedPayload);

      // Assertions
      expect(mockDecode).toHaveBeenCalledTimes(1);
      expect(mockDecode).toHaveBeenCalledWith(Buffer.from(encodedKey, 'base64'));
      expect(result).toEqual([decodedKey, null]);
    });
  });
});

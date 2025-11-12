/* eslint-disable no-bitwise */
export interface CompressionMetadata {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  originalBitLength: number;
  compressedBitLength: number;
}

interface HuffmanNode {
  value: number | null;
  frequency: number;
  left?: HuffmanNode;
  right?: HuffmanNode;
}

interface CompressionOutput {
  buffer: Buffer;
  metadata: CompressionMetadata;
}

const FREQUENCY_TABLE_SIZE = 256;
const HEADER_OFFSET_BYTES = 4;
const HEADER_SIZE_BYTES = HEADER_OFFSET_BYTES + FREQUENCY_TABLE_SIZE * 4;

const buildFrequencyTable = (input: Buffer): number[] => {
  const frequencies = Array.from({ length: FREQUENCY_TABLE_SIZE }, () => 0);

  for (let i = 0; i < input.length; i += 1) {
    const value = input[i];

    if (value === undefined) {
      continue;
    }

    const current = frequencies[value] ?? 0;
    frequencies[value] = current + 1;
  }

  return frequencies;
};

const buildHuffmanTree = (frequencies: number[]): HuffmanNode | null => {
  const nodes: HuffmanNode[] = [];

  frequencies.forEach((frequency, value) => {
    if (frequency > 0) {
      nodes.push({ value, frequency });
    }
  });

  if (nodes.length === 0) {
    return null;
  }

  if (nodes.length === 1) {
    const singleNode = nodes[0];

    if (!singleNode) {
      return null;
    }

    return {
      value: null,
      frequency: singleNode.frequency,
      left: singleNode,
    };
  }

  while (nodes.length > 1) {
    nodes.sort((a, b) => a.frequency - b.frequency);

    const left = nodes.shift();
    const right = nodes.shift();

    if (!left || !right) {
      break;
    }

    nodes.push({
      value: null,
      frequency: left.frequency + right.frequency,
      left,
      right,
    });
  }

  return nodes[0] ?? null;
};

const buildCodeTable = (root: HuffmanNode | null): string[] => {
  const codes = Array.from({ length: FREQUENCY_TABLE_SIZE }, () => '');

  if (!root) {
    return codes;
  }

  const traverse = (node: HuffmanNode, prefix: string): void => {
    if (node.value !== null) {
      codes[node.value] = prefix || '0';
      return;
    }

    if (node.left) {
      traverse(node.left, `${prefix}0`);
    }

    if (node.right) {
      traverse(node.right, `${prefix}1`);
    }
  };

  traverse(root, '');
  return codes;
};

const calculateTotalBits = (frequencies: number[], codes: string[]): number => {
  return frequencies.reduce((accumulator, frequency, index) => {
    const code = codes[index];

    if (frequency === 0 || !code) {
      return accumulator;
    }

    return accumulator + frequency * code.length;
  }, 0);
};

const writeHeader = (target: Buffer, frequencies: number[], originalSize: number): void => {
  target.writeUInt32BE(originalSize, 0);

  frequencies.forEach((frequency, index) => {
    target.writeUInt32BE(frequency ?? 0, HEADER_OFFSET_BYTES + index * 4);
  });
};

const writeCompressedBody = (
  target: Buffer,
  dataStartIndex: number,
  input: Buffer,
  codes: string[],
): void => {
  let bitPosition = 0;

  for (let byteIndex = 0; byteIndex < input.length; byteIndex += 1) {
    const symbol = input[byteIndex];

    if (symbol === undefined) {
      continue;
    }

    const code = codes[symbol];

    if (!code) {
      throw new Error(`Missing Huffman code for byte value ${symbol}.`);
    }

    for (let i = 0; i < code.length; i += 1) {
      if (code[i] === '1') {
        const absoluteBitIndex = bitPosition;
        const targetByteIndex = dataStartIndex + Math.floor(absoluteBitIndex / 8);
        const bitOffset = 7 - (absoluteBitIndex % 8);

        const currentByte = target[targetByteIndex] ?? 0;
        target[targetByteIndex] = currentByte | (1 << bitOffset);
      }

      bitPosition += 1;
    }
  }
};

export const compressBuffer = (input: Buffer): CompressionOutput => {
  const frequencies = buildFrequencyTable(input);
  const tree = buildHuffmanTree(frequencies);
  const codes = buildCodeTable(tree);
  const totalBits = calculateTotalBits(frequencies, codes);
  const bodyByteLength = Math.ceil(totalBits / 8);

  const compressedBuffer = Buffer.alloc(HEADER_SIZE_BYTES + bodyByteLength);

  writeHeader(compressedBuffer, frequencies, input.length);

  if (input.length > 0) {
    writeCompressedBody(compressedBuffer, HEADER_SIZE_BYTES, input, codes);
  }

  const metadata: CompressionMetadata = {
    originalSize: input.length,
    compressedSize: compressedBuffer.length,
    compressionRatio:
      input.length === 0 ? 0 : Number((compressedBuffer.length / input.length).toFixed(4)),
    originalBitLength: input.length * 8,
    compressedBitLength: totalBits,
  };

  return {
    buffer: compressedBuffer,
    metadata,
  };
};

export const decompressBuffer = (compressed: Buffer): Buffer => {
  if (compressed.length < HEADER_SIZE_BYTES) {
    throw new Error('Invalid compressed buffer: header is incomplete.');
  }

  const originalSize = compressed.readUInt32BE(0);

  if (originalSize === 0) {
    return Buffer.alloc(0);
  }

  const frequencies = Array.from({ length: FREQUENCY_TABLE_SIZE }, (_, index) =>
    compressed.readUInt32BE(HEADER_OFFSET_BYTES + index * 4),
  );

  const root = buildHuffmanTree(frequencies);

  if (!root) {
    throw new Error('Invalid compressed buffer: empty Huffman tree.');
  }

  const output = Buffer.alloc(originalSize);
  let outputIndex = 0;
  let node: HuffmanNode | null = root;
  let bitIndex = 0;
  const dataStartIndex = HEADER_SIZE_BYTES;
  const totalDataBits = (compressed.length - HEADER_SIZE_BYTES) * 8;

  while (outputIndex < originalSize && bitIndex < totalDataBits) {
    const byteIndex = dataStartIndex + Math.floor(bitIndex / 8);
    const bitOffset = 7 - (bitIndex % 8);
    const sourceByte = compressed[byteIndex] ?? 0;
    const currentBit = (sourceByte >> bitOffset) & 1;
    bitIndex += 1;

    node = currentBit === 0 ? node?.left ?? null : node?.right ?? null;

    if (!node) {
      throw new Error('Failed to traverse Huffman tree during decompression.');
    }

    if (node.value !== null) {
      output[outputIndex] = node.value;
      outputIndex += 1;
      node = root;
    }
  }

  if (outputIndex !== originalSize) {
    throw new Error('Decompression failed: output size mismatch.');
  }

  return output;
};


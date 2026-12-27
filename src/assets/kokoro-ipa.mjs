// Kokoro's tokenizer consumes phonemes; bypass its English grapheme-to-phoneme step.
export async function synthesizeIPA(model, text) {
  const ipa = text.replaceAll('g', 'ɡ').replaceAll('-', ' ').replace(/\s+/g, ' ').trim();
  const vocab = new Set(model.tokenizer.model.vocab);
  const unsupported = [...new Set([...ipa].filter(char => !vocab.has(char)))];
  if (unsupported.length) throw new Error(`Unsupported IPA symbols: ${unsupported.join(' ')}`);
  if (!ipa) throw new Error('No IPA to speak.');
  const {input_ids} = model.tokenizer(ipa);
  if (input_ids.dims.at(-1) > 512) throw new Error('IPA is too long for Kokoro (maximum 510 symbols).');
  return model.generate_from_ids(input_ids, {voice:'af_heart'});
}

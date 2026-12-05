#!/usr/bin/env bash
# User-local CPU Kaldi diagnostic. No training, sudo, Docker or application writes.
set -euo pipefail
root="$HOME/.local/share/ela-gopt-poc-20261128"
test -f "$root/ELA_POC_OWNER"
project=$(cd -- "$(dirname -- "$0")/../.." && pwd)
target="$project/.artifacts/gopt-kaldi-review"
if test -L "$root/work"; then
  test "$(readlink "$root/work")" = "$target"
elif test -e "$root/work"; then
  printf 'Refusing unknown existing work path\n' >&2
  exit 1
else
  ln -s "$target" "$root/work"
fi
export PATH="$root/env/bin:$PATH"
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
cd "$root/work"
raw="$root/work/raw-wav"
model="$root/work/acoustic/chain"
extractor="$root/work/acoustic/extractor"
stage=${1:?acoustic or align required}
compute_posteriors() {
  # Reproduce GOPT author's linked recipe: default chain output branch.
  # The author's 3.203/4.045 feature normalization is not for xent log-softmax.
  # These are frontend scores, never interpreted directly as pronunciation grades.
  nnet3-compute --use-gpu=no --online-ivectors="scp:$raw/ivectors.scp" --online-ivector-period=10 \
    "$raw/original.raw" "scp:$raw/mfcc.scp" "ark:$raw/posteriors.ark"
}
if test "$stage" = acoustic; then
  test -f "$model/final.mdl"
  compute-mfcc-feats --config="$target/kaldi/egs/librispeech/s5/conf/mfcc_hires.conf" \
    "scp:$raw/wav.scp" "ark,scp:$raw/mfcc.ark,$raw/mfcc.scp"
  # Same online extractor options as Kaldi's official extraction recipe.
  tr ' ' '\n' < "$extractor/splice_opts" > "$raw/splice.conf"
  cat > "$raw/ivector.conf" <<EOF
--cmvn-config=$extractor/online_cmvn.conf
--splice-config=$raw/splice.conf
--lda-matrix=$extractor/final.mat
--global-cmvn-stats=$extractor/global_cmvn.stats
--diag-ubm=$extractor/final.dubm
--ivector-extractor=$extractor/final.ie
--ivector-period=10
--num-gselect=5
--min-post=0.025
--posterior-scale=0.1
--max-remembered-frames=1000
--max-count=0
EOF
  ivector-extract-online2 --config="$raw/ivector.conf" "ark:$raw/spk2utt" \
    "scp:$raw/mfcc.scp" "ark,scp:$raw/ivectors.ark,$raw/ivectors.scp"
  nnet3-am-copy --raw=true "$model/final.mdl" "$raw/original.raw"
  compute_posteriors
elif test "$stage" = posterior; then
  compute_posteriors
elif test "$stage" = align; then
  compile-train-graphs-without-lexicon --read-disambig-syms="$raw/disambig.int" "$model/tree" "$model/final.mdl" \
    "ark:$raw/text.int" "ark:$raw/text-phone.int" "ark:$raw/graphs.ark"
  align-compiled-mapped --beam=20 --retry-beam=80 --transition-scale=1.0 \
    --acoustic-scale=0.1 --self-loop-scale=0.1 "$model/final.mdl" \
    "ark:$raw/graphs.ark" "ark:$raw/hyp-posteriors.ark" "ark:$raw/ali.ark"
  ali-to-phones --per-frame=true "$model/final.mdl" "ark:$raw/ali.ark" "ark:$raw/ali-phone.ark"
  compute-gop --phone-map="$raw/phone-map.int" --skip-phones-string=0:1:2 "$model/final.mdl" \
    "ark:$raw/ali.ark" "ark:$raw/ali-phone.ark" "ark:$raw/hyp-posteriors.ark" \
    "ark:$raw/gop.ark" "ark:$raw/features.ark"
elif test "$stage" = gop; then
  # Same reserved-phone masking as the author's recipe, including LPR columns.
  compute-gop --phone-map="$raw/phone-map.int" --skip-phones-string=0:1:2 "$model/final.mdl" \
    "ark:$raw/ali.ark" "ark:$raw/ali-phone.ark" "ark:$raw/hyp-posteriors.ark" \
    "ark:$raw/gop.ark" "ark:$raw/features.ark"
else
  printf 'Unknown stage\n' >&2
  exit 1
fi

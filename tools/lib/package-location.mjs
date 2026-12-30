// Candidate verification must not replace the owner's known-good executable.
// WW_PACKAGED=1 plus WW_CANDIDATE=1 selects the dedicated staging directory.
export const packageDir=process.env.WW_CANDIDATE==='1'?'dist/Warm Water.candidate':'dist/Warm Water';

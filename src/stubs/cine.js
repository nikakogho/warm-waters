export const create=ctx=>({shake(){},update(){if(ctx.state==='intro')ctx.setState('playing');if(ctx.state==='outro')ctx.setState('complete')}})

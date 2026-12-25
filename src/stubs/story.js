export const create=ctx=>({objectives:[],data:{},reset(){},init(){ctx.bus.on('outpost:cleared',()=>ctx.setState('outro'))}})

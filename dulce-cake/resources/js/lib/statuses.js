// Fluxo do pedido (a ordem aqui é a linha do tempo mostrada ao cliente).
export const STATUS_FLOW = ['pending', 'confirmed', 'preparing', 'ready', 'delivered'];

export const STATUS = {
    pending: { label: 'Aguardando confirmação', tone: 'bg-strawberry/50 text-cocoa', color: '#e8b4b8' },
    confirmed: { label: 'Confirmado', tone: 'bg-[#f3e2d2] text-[#7a4a2a]', color: '#d9a58f' },
    preparing: { label: 'Em preparo', tone: 'bg-terracotta/15 text-terracotta-deep', color: '#c86d51' },
    ready: { label: 'Pronto', tone: 'bg-sage/20 text-[#3f5a33]', color: '#6f8a5f' },
    delivered: { label: 'Entregue', tone: 'bg-[#e9e4df] text-caramel', color: '#7a6a63' },
    cancelled: { label: 'Cancelado', tone: 'bg-danger/10 text-danger', color: '#cfc6c0' },
};

// Próxima ação do painel para cada status.
export const NEXT_ACTION = {
    pending: { status: 'confirmed', label: 'Confirmar pedido' },
    confirmed: { status: 'preparing', label: 'Começar a preparar' },
    preparing: { status: 'ready', label: 'Marcar como pronto' },
    ready: { status: 'delivered', label: 'Marcar como entregue' },
};

export const PAYMENT_METHODS = [
    { value: 'pix', label: 'Pix', hint: 'Você recebe a chave ao finalizar' },
    { value: 'cash', label: 'Dinheiro', hint: 'Pague na entrega ou na retirada' },
    { value: 'card', label: 'Cartão', hint: 'Maquininha na entrega ou na retirada' },
];

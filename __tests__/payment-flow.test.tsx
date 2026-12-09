import React from 'react';
import {act,create,type ReactTestRenderer} from 'react-test-renderer';
import {PrimaryAction} from '../src/components/Layout';
import {PaymentCheckoutScreen} from '../src/screens/public/PaymentCheckoutScreen';
import {ordersApi} from '../src/api/endpoints';
import {openPaymentBrowser,securePaymentUrl} from '../src/payments/browser';
import {InAppBrowser} from 'react-native-inappbrowser-reborn';
import {Linking} from 'react-native';
jest.mock('../src/api/endpoints',()=>({ordersApi:{create:jest.fn(),settle:jest.fn()}}));
const pending={id:'order-1',number:42,total:{amountMinor:12500,currency:'NGN'},receiptAvailable:false,status:'pending' as const,payment:{next:{authorizationUrl:'https://checkout.paystack.com/test'}}};
let tree:ReactTestRenderer;
const paid=jest.fn();
const button=(label:string)=>tree.root.findAllByType(PrimaryAction).find(node=>node.props.label===label)!;
beforeEach(()=>{jest.clearAllMocks();jest.mocked(InAppBrowser.isAvailable).mockResolvedValue(true);jest.mocked(InAppBrowser.open).mockResolvedValue({type:'dismiss'});});
afterEach(async()=>{if(tree)await act(async()=>tree.unmount());});
const render=async()=>{await act(async()=>{tree=create(<PaymentCheckoutScreen courseCount={1} total={125} onBack={jest.fn()} onSupport={jest.fn()} onPaid={paid}/>);});};
test('rejects insecure checkout URLs before opening native UI',async()=>{
 expect(()=>securePaymentUrl('http://checkout.paystack.com/test')).toThrow();
 expect(()=>securePaymentUrl('https://user:secret@example.com')).toThrow();
 await expect(openPaymentBrowser('javascript:alert(1)')).rejects.toThrow();
 expect(InAppBrowser.open).not.toHaveBeenCalled();
});
test('browser cancellation never marks a pending order paid; refresh reuses it',async()=>{
 jest.mocked(ordersApi.create).mockResolvedValue(pending);jest.mocked(ordersApi.settle).mockResolvedValue(pending);
 await render();await act(async()=>button('Continue to secure payment').props.onPress());
 expect(ordersApi.create).toHaveBeenCalledTimes(1);expect(paid).not.toHaveBeenCalled();
 await act(async()=>button('Refresh payment status').props.onPress());
 expect(ordersApi.create).toHaveBeenCalledTimes(1);expect(ordersApi.settle).toHaveBeenLastCalledWith('order-1');expect(paid).not.toHaveBeenCalled();
});
test('only server-paid result completes checkout and double taps do not duplicate orders',async()=>{
 let finish!:(value:typeof pending)=>void;
 jest.mocked(ordersApi.create).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
 jest.mocked(ordersApi.settle).mockResolvedValue({...pending,status:'paid'});
 await render();const action=button('Continue to secure payment').props.onPress;
 await act(async()=>{action();action();});expect(ordersApi.create).toHaveBeenCalledTimes(1);
 await act(async()=>finish(pending));expect(paid).toHaveBeenCalledTimes(1);expect(paid.mock.calls[0][0].status).toBe('paid');
});
test('payment return closes browser, removes listener and does not interpret success params',async()=>{
 let callback:((event:{url:string})=>void)|undefined;
 const remove=jest.fn();jest.spyOn(Linking,'addEventListener').mockImplementation((_event,listener)=>{callback=listener;return {remove};});
 jest.mocked(InAppBrowser.open).mockImplementationOnce(async()=>{callback?.({url:'yizelearn://payment?status=success'});return {type:'dismiss'};});
 await openPaymentBrowser(pending.payment.next.authorizationUrl);
 expect(InAppBrowser.close).toHaveBeenCalled();expect(remove).toHaveBeenCalled();
 jest.restoreAllMocks();
});

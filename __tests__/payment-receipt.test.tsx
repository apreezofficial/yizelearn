import React from 'react';
import {act,create,type ReactTestRenderer} from 'react-test-renderer';
import {Share} from 'react-native';
import {PaymentReceipt} from '../src/components/PaymentReceipt';
import {PrimaryAction} from '../src/components/Layout';
import {accountApi,type PaymentReceipt as ReceiptData} from '../src/api/endpoints';
import {InAppBrowser} from 'react-native-inappbrowser-reborn';
jest.mock('../src/api/endpoints',()=>({accountApi:{receipt:jest.fn()}}));
const receipt:ReceiptData={id:'receipt-1',orderId:'order-1',number:42,issuedAt:'2026-12-08T10:00:00Z',total:{amountMinor:12345,currency:'USD'},method:'card',cardLast4:'1234',pdfUrl:null,emailedAt:null};
let tree:ReactTestRenderer;
afterEach(async()=>{await act(async()=>tree.unmount());jest.restoreAllMocks();});
test('receipt uses API currency and does not invent email delivery or a PDF',async()=>{
 await act(async()=>{tree=create(<PaymentReceipt receipt={receipt} titles={['Python foundations']}/>);});
 const text=JSON.stringify(tree.toJSON());
 expect(text).toContain('$123.45');expect(text).toContain('Python foundations');expect(text).not.toContain('Emailed');
 expect(tree.root.findAllByType(PrimaryAction).find(node=>node.props.label==='Open official PDF')!.props.disabled).toBe(true);
});
test('PDF action obtains a fresh signed link; share text excludes signed URLs',async()=>{
 jest.mocked(accountApi.receipt).mockResolvedValue({...receipt,pdfUrl:'https://files.example.com/fresh?sig=private'});
 await act(async()=>{tree=create(<PaymentReceipt receipt={{...receipt,pdfUrl:'https://files.example.com/stale?sig=old'}}/>);});
 await act(async()=>tree.root.findAllByType(PrimaryAction).find(node=>node.props.label==='Open official PDF')!.props.onPress());
 expect(accountApi.receipt).toHaveBeenCalledWith('order-1');expect(InAppBrowser.open).toHaveBeenCalledWith('https://files.example.com/fresh?sig=private',expect.any(Object));
 const share=jest.spyOn(Share,'share').mockResolvedValue({action:Share.sharedAction,activityType:undefined});
 await act(async()=>tree.root.findAllByType(PrimaryAction).find(node=>node.props.label==='Share receipt details')!.props.onPress());
 expect(JSON.stringify(share.mock.calls)).not.toContain('sig=');
});

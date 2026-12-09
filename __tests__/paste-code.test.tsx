import React from 'react';
import {act,create,type ReactTestRenderer} from 'react-test-renderer';
import Clipboard from '@react-native-clipboard/clipboard';
import {PasteCode} from '../src/components/PasteCode';
let tree:ReactTestRenderer;
afterEach(async()=>{await act(async()=>tree.unmount());jest.clearAllMocks();});
test('reads clipboard only on tap and normalizes a complete formatted code',async()=>{
 const onPaste=jest.fn();jest.mocked(Clipboard.getString).mockResolvedValue('123-456');
 await act(async()=>{tree=create(<PasteCode onPaste={onPaste}/>);});expect(Clipboard.getString).not.toHaveBeenCalled();
 await act(async()=>tree.root.findAll(node=>node.props.accessibilityLabel==='Paste verification code'&&typeof node.props.onPress==='function')[0].props.onPress());expect(onPaste).toHaveBeenCalledWith('123456');
});
test('rejects unrelated or incomplete clipboard content',async()=>{
 const onPaste=jest.fn();jest.mocked(Clipboard.getString).mockResolvedValue('Your reference 123456789');
 await act(async()=>{tree=create(<PasteCode onPaste={onPaste}/>);});await act(async()=>tree.root.findAll(node=>node.props.accessibilityLabel==='Paste verification code'&&typeof node.props.onPress==='function')[0].props.onPress());expect(onPaste).not.toHaveBeenCalled();
});

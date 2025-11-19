import axios from 'axios';
import { URL } from '@env';
export const deleteProduct = async (deletedata,quantiter,id_produit,carton,iscarton) => {
  console.log(deletedata,quantiter,id_produit);
  try {
    const response = await axios.put( `${URL}/phpfolderv2/deleteligne.php`, {
      headers: {
        'Content-Type': 'application/json'
      },
      id:deletedata,
      quantiter:quantiter,
      idprod:id_produit,
      carton:carton,
      iscarton:iscarton,
    });

    console.log(response.data);
  } catch (error) {
    console.error(error);
  }
};

export const updateProduct = async (editeddata) => {
  try {
    console.log('lol', editeddata);
    const response = await axios.put(
      `${URL}/phpfolderv2/updateligne.php`,
      {
        headers: {
          'Content-Type': 'application/json'
        },
        idlignecommande: editeddata[0],
        stock: editeddata[1],
        idprod: editeddata[2],
        carton: editeddata[4],
        iscarton: editeddata[5],
      }
    );
    console.log(response.data);
  } catch (error) {
    console.error(error);
  }
};

export const AddProductToCommand = async (addedData) => {
  console.log(addedData);
  try {
    const response = await axios.post( `${URL}/phpfolderv2/addproduct.php`, {
      headers: {

        'Content-Type': 'application/json'
      },
      idprod:addedData.idProduct,
      category:addedData.category,
      libeller:addedData.libeller,
      idcmd:addedData.idcmd,
      tva:addedData.tva,
      prix_ht:addedData.price,
      quantiter:addedData.quantiter,
      carton: addedData.carton,
      iscarton: addedData.iscarton,
    });

   console.log(response.data);
  } catch (error) {
    console.error(error);
  }
};

